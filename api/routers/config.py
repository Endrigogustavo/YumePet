"""
Router de configuração — retorna status do sistema para o app mobile.
"""

import os

from fastapi import APIRouter

router = APIRouter()


@router.get(
    "/status",
    summary="Status da configuração do sistema",
    description="Retorna qual provedor de IA está ativo e se o chat está pronto para uso.",
)
async def get_config_status() -> dict:
    """
    Informa ao app mobile qual provedor de IA está configurado e se o serviço
    está operacional. Útil para exibir badges de status na interface.

    Retorna:
    - **ai_provider**: provedor ativo (`anthropic`, `openai` ou `fallback`)
    - **ai_ready**: `true` se pelo menos uma API key está configurada
    - **version**: versão atual da API
    - **service**: nome do serviço
    """
    anthropic_ready = bool(os.getenv("ANTHROPIC_API_KEY"))
    openai_ready = bool(os.getenv("OPENAI_API_KEY"))

    if anthropic_ready:
        provider = "anthropic"
    elif openai_ready:
        provider = "openai"
    else:
        provider = "fallback"

    return {
        "ai_provider": provider,
        "ai_ready": anthropic_ready or openai_ready,
        "version": "1.0.0",
        "service": "YumePet API",
    }
