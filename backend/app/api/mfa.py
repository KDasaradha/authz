from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.models.user import User, MfaSettings, AuditLog
from app.schemas.auth import MfaSetupRequest, MfaResponse, MfaVerifyRequest
from app.api.auth import get_current_user
from app.core.config import settings
import pyotp
import qrcode
import io
import base64
import json
import random
import string
from datetime import datetime, timedelta
import httpx
import os

router = APIRouter()

def generate_backup_codes(count: int = 10) -> list:
    """Generate backup codes for MFA"""
    codes = []
    for _ in range(count):
        code = ''.join(random.choices(string.digits, k=8))
        codes.append(code)
    return codes

def send_sms_code(phone: str, code: str):
    """Send SMS verification code using Twilio"""
    if not settings.TWILIO_ACCOUNT_SID or not settings.TWILIO_AUTH_TOKEN:
        # For demo purposes, just print the code
        print(f"SMS Code for {phone}: {code}")
        return True
    
    try:
        from twilio.rest import Client
        client = Client(settings.TWILIO_ACCOUNT_SID, settings.TWILIO_AUTH_TOKEN)
        
        message = client.messages.create(
            body=f"Your verification code is: {code}",
            from_=settings.TWILIO_PHONE_NUMBER,
            to=phone
        )
        return True
    except Exception as e:
        print(f"Failed to send SMS: {e}")
        return False

def send_email_code(email: str, code: str):
    """Send email verification code using SendGrid"""
    if not settings.SENDGRID_API_KEY or not settings.FROM_EMAIL:
        # For demo purposes, just print the code
        print(f"Email Code for {email}: {code}")
        return True
    
    try:
        from sendgrid import SendGridAPIClient
        from sendgrid.helpers.mail import Mail
        
        message = Mail(
            from_email=settings.FROM_EMAIL,
            to=email,
            subject="Your Verification Code",
            html_content=f"<strong>Your verification code is: {code}</strong>"
        )
        
        sg = SendGridAPIClient(settings.SENDGRID_API_KEY)
        response = sg.send(message)
        return True
    except Exception as e:
        print(f"Failed to send email: {e}")
        return False

@router.post("/mfa/setup", response_model=MfaResponse)
async def setup_mfa(
    request: MfaSetupRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Setup MFA for user"""
    
    if request.method == "totp":
        # Generate TOTP secret
        secret = pyotp.random_base32()
        totp_uri = pyotp.totp.TOTP(secret).provisioning_uri(
            name=current_user.email,
            issuer_name=settings.TOTP_ISSUER
        )
        
        # Generate QR code
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(totp_uri)
        qr.make(fit=True)
        
        img = qr.make_image(fill_color="black", back_color="white")
        buffer = io.BytesIO()
        img.save(buffer, format='PNG')
        qr_code = base64.b64encode(buffer.getvalue()).decode()
        
        # Generate backup codes
        backup_codes = generate_backup_codes()
        
        # Save MFA settings (but don't enable yet)
        mfa_settings = MfaSettings(
            user_id=current_user.id,
            method="totp",
            secret=secret,
            backup_codes=json.dumps(backup_codes),
            is_enabled=False
        )
        
        # Remove existing TOTP settings
        existing = db.query(MfaSettings).filter(
            MfaSettings.user_id == current_user.id,
            MfaSettings.method == "totp"
        ).first()
        if existing:
            db.delete(existing)
        
        db.add(mfa_settings)
        db.commit()
        
        return MfaResponse(
            message="TOTP setup initiated. Please verify to enable.",
            qr_code=f"data:image/png;base64,{qr_code}",
            backup_codes=backup_codes,
            is_enabled=False
        )
    
    elif request.method == "sms":
        if not request.phone:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Phone number is required for SMS MFA"
            )
        
        # Generate verification code
        code = ''.join(random.choices(string.digits, k=6))
        
        # Send SMS
        if not send_sms_code(request.phone, code):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send SMS verification code"
            )
        
        # Save MFA settings
        mfa_settings = MfaSettings(
            user_id=current_user.id,
            method="sms",
            phone=request.phone,
            secret=code,  # Store temporary code
            is_enabled=False
        )
        
        # Remove existing SMS settings
        existing = db.query(MfaSettings).filter(
            MfaSettings.user_id == current_user.id,
            MfaSettings.method == "sms"
        ).first()
        if existing:
            db.delete(existing)
        
        db.add(mfa_settings)
        db.commit()
        
        return MfaResponse(
            message="SMS verification code sent. Please verify to enable.",
            is_enabled=False
        )
    
    elif request.method == "email":
        if not request.email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email is required for Email MFA"
            )
        
        # Generate verification code
        code = ''.join(random.choices(string.digits, k=6))
        
        # Send email
        if not send_email_code(request.email, code):
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send email verification code"
            )
        
        # Save MFA settings
        mfa_settings = MfaSettings(
            user_id=current_user.id,
            method="email",
            email=request.email,
            secret=code,  # Store temporary code
            is_enabled=False
        )
        
        # Remove existing email settings
        existing = db.query(MfaSettings).filter(
            MfaSettings.user_id == current_user.id,
            MfaSettings.method == "email"
        ).first()
        if existing:
            db.delete(existing)
        
        db.add(mfa_settings)
        db.commit()
        
        return MfaResponse(
            message="Email verification code sent. Please verify to enable.",
            is_enabled=False
        )
    
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported MFA method"
        )

@router.post("/mfa/verify", response_model=MfaResponse)
async def verify_mfa(
    request: MfaVerifyRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verify MFA setup or login"""
    
    # Get MFA settings
    mfa_settings = db.query(MfaSettings).filter(
        MfaSettings.user_id == current_user.id,
        MfaSettings.method == request.method
    ).first()
    
    if not mfa_settings:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="MFA settings not found for this method"
        )
    
    if request.method == "totp":
        # Verify TOTP code
        totp = pyotp.TOTP(mfa_settings.secret)
        
        if totp.verify(request.code):
            # Enable MFA
            mfa_settings.is_enabled = True
            db.commit()
            
            # Log MFA enable
            audit_log = AuditLog(
                user_id=current_user.id,
                action="mfa_enabled",
                resource_type="mfa",
                details=f'{{"method": "totp"}}',
                ip_address="127.0.0.1",
                user_agent="FastAPI Client"
            )
            db.add(audit_log)
            db.commit()
            
            return MfaResponse(
                message="TOTP MFA enabled successfully",
                is_enabled=True
            )
        else:
            # Check backup codes
            try:
                backup_codes = json.loads(mfa_settings.backup_codes or "[]")
                if request.code in backup_codes:
                    backup_codes.remove(request.code)
                    mfa_settings.backup_codes = json.dumps(backup_codes)
                    mfa_settings.is_enabled = True
                    db.commit()
                    
                    return MfaResponse(
                        message="TOTP MFA enabled successfully (backup code used)",
                        is_enabled=True
                    )
            except:
                pass
            
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification code"
            )
    
    elif request.method == "sms":
        # Verify SMS code
        if mfa_settings.secret == request.code:
            # Enable MFA
            mfa_settings.is_enabled = True
            mfa_settings.secret = None  # Clear temporary code
            db.commit()
            
            # Log MFA enable
            audit_log = AuditLog(
                user_id=current_user.id,
                action="mfa_enabled",
                resource_type="mfa",
                details=f'{{"method": "sms"}}',
                ip_address="127.0.0.1",
                user_agent="FastAPI Client"
            )
            db.add(audit_log)
            db.commit()
            
            return MfaResponse(
                message="SMS MFA enabled successfully",
                is_enabled=True
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification code"
            )
    
    elif request.method == "email":
        # Verify email code
        if mfa_settings.secret == request.code:
            # Enable MFA
            mfa_settings.is_enabled = True
            mfa_settings.secret = None  # Clear temporary code
            db.commit()
            
            # Log MFA enable
            audit_log = AuditLog(
                user_id=current_user.id,
                action="mfa_enabled",
                resource_type="mfa",
                details=f'{{"method": "email"}}',
                ip_address="127.0.0.1",
                user_agent="FastAPI Client"
            )
            db.add(audit_log)
            db.commit()
            
            return MfaResponse(
                message="Email MFA enabled successfully",
                is_enabled=True
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification code"
            )
    
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported MFA method"
        )

@router.post("/mfa/disable")
async def disable_mfa(
    method: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Disable MFA for user"""
    
    mfa_settings = db.query(MfaSettings).filter(
        MfaSettings.user_id == current_user.id,
        MfaSettings.method == method
    ).first()
    
    if not mfa_settings:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="MFA settings not found for this method"
        )
    
    db.delete(mfa_settings)
    db.commit()
    
    # Log MFA disable
    audit_log = AuditLog(
        user_id=current_user.id,
        action="mfa_disabled",
        resource_type="mfa",
        details=f'{{"method": "{method}"}}',
        ip_address="127.0.0.1",
        user_agent="FastAPI Client"
    )
    db.add(audit_log)
    db.commit()
    
    return {"message": f"{method.upper()} MFA disabled successfully"}

@router.get("/mfa/status")
async def get_mfa_status(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get MFA status for user"""
    
    mfa_settings = db.query(MfaSettings).filter(
        MfaSettings.user_id == current_user.id
    ).all()
    
    status = {}
    for setting in mfa_settings:
        status[setting.method] = {
            "is_enabled": setting.is_enabled,
            "phone": setting.phone if setting.method == "sms" else None,
            "email": setting.email if setting.method == "email" else None,
            "has_backup_codes": bool(setting.backup_codes) if setting.method == "totp" else False
        }
    
    return {"mfa_status": status}