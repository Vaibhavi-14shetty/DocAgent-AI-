from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class DocumentMetadata(BaseModel):
    filename: str
    document_type: str
    category: str
    confidence: float
    uploaded_at: Optional[datetime] = None
