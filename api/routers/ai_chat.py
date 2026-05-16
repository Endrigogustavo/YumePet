"""
AI Chat Router — Interface conversacional empática do YumePet
"""

from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field, field_validator

from services.ai_service import ai_chat_service
from utils.logger import setup_logger

router = APIRouter()
logger = setup_logger(__name__)

_MAX_MESSAGE_LENGTH = 2000


class ChatRequest(BaseModel):
    """Requisição de chat com o YumePet."""

    message: str = Field(..., description="Mensagem enviada pelo usuário (máx. 2000 caracteres)")
    emotion: str = Field("neutral", description="Emoção detectada no rosto do usuário")
    confidence: float = Field(0.5, ge=0.0, le=1.0, description="Confiança da detecção (0–1)")
    history: Optional[list] = Field(None, description="Histórico recente da conversa (opcional)")
    session_id: Optional[str] = Field(None, description="ID da sessão para contexto futuro (opcional)")

    @field_validator("message")
    @classmethod
    def message_must_not_be_empty_or_too_long(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("A mensagem não pode estar vazia.")
        if len(v) > _MAX_MESSAGE_LENGTH:
            raise ValueError(
                f"Mensagem muito longa. Máximo permitido: {_MAX_MESSAGE_LENGTH} caracteres."
            )
        return v


class ChatResponse(BaseModel):
    """Resposta gerada pelo YumePet."""

    response: str = Field(..., description="Resposta empática gerada pela IA")
    emotion_context: str = Field(..., description="Emoção que foi usada como contexto")
    provider: str = Field(..., description="Provedor de IA utilizado (anthropic / openai / fallback)")


@router.post(
    "/",
    response_model=ChatResponse,
    summary="Chat com IA empática",
    description=(
        "Envia uma mensagem para o YumePet. "
        "A resposta é adaptada com base na emoção detectada no rosto do usuário. "
        f"Limite de {_MAX_MESSAGE_LENGTH} caracteres por mensagem."
    ),
)
async def chat(request: ChatRequest) -> ChatResponse:
    """
    Endpoint principal de chat empático.

    - **message**: texto enviado pelo usuário
    - **emotion**: emoção detectada pela câmera (ex: happy, sad, angry…)
    - **confidence**: grau de certeza da detecção facial (0.0 a 1.0)
    - **history**: histórico da conversa para manter contexto (opcional)
    - **session_id**: identificador de sessão para uso futuro (opcional)
    """
    try:
        response_text, provider = await ai_chat_service.generate_response(
            user_message=request.message,
            emotion=request.emotion,
            confidence=request.confidence,
            conversation_history=request.history,
        )
    except Exception as exc:
        logger.error(f"Erro inesperado no endpoint de chat: {exc}", exc_info=True)
        raise HTTPException(status_code=500, detail="Erro ao processar a mensagem. Tente novamente.")

    return ChatResponse(
        response=response_text,
        emotion_context=request.emotion,
        provider=provider,
    )
