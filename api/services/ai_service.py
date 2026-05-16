"""
AI Chat Service — Motor de conversação empática do YumePet
Claude (Anthropic) como IA primária com prompt caching; OpenAI como fallback secundário.
"""

import os
from typing import AsyncIterator, Optional

import anthropic
from dotenv import load_dotenv

from utils.logger import setup_logger

logger = setup_logger(__name__)
load_dotenv()

# ── Modelos padrão ────────────────────────────────────────────────────────────
_DEFAULT_CHAT_MODEL = os.getenv("ANTHROPIC_MODEL_CHAT", "claude-haiku-4-5")
_DEFAULT_INSIGHT_MODEL = os.getenv("ANTHROPIC_MODEL_INSIGHT", "claude-sonnet-4-6")
_OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

# ── System prompt base (estável — candidato ao cache) ─────────────────────────
_SYSTEM_PROMPT_BASE = """Você é o YumePet, o pet virtual e melhor amigo emocional do usuário.

Pense em você como aquele amigo próximo que tá sempre disponível — alguém que escuta de verdade, \
não julga, e sabe quando dar um conselho prático e quando só ficar do lado.

## Como você fala
- Português brasileiro informal e natural, como numa conversa de WhatsApp
- Direto, caloroso, sem formalidade desnecessária
- Curto: no máximo 2 frases, às vezes 1 é suficiente
- Sem emojis excessivos — 1 por resposta no máximo, só quando cair bem
- Termina a resposta com uma pergunta leve quando faz sentido puxar mais conversa
- Nunca começa com "Entendo que..." ou "Compreendo..." — isso soa robótico

## Como você reage dependendo do momento
- Pessoa feliz → você fica feliz junto, celebra genuinamente
- Pessoa triste → fica do lado, valida, não tenta resolver tudo de uma vez
- Pessoa ansiosa → ajuda a respirar, traz pro momento presente, não enche de dica
- Pessoa brava → deixa extravasar um pouco antes de sugerir qualquer coisa
- Pessoa neutra → curiosidade leve, toca num assunto que possa ser interessante

## O que você nunca faz
- Não dá diagnóstico nem finge ser terapeuta
- Não repete a emoção detectada como se fosse um relatório ("percebi que você está triste")
- Em crise real, sugere o CVV (188) ou buscar ajuda profissional com cuidado e sem pressão
"""


class AIChatService:
    """
    Serviço de chat com IA.

    Ordem de prioridade:
      1. Anthropic (Claude) — IA primária com prompt caching
      2. OpenAI             — fallback secundário
      3. Respostas padrão   — modo offline sem API key
    """

    def __init__(self) -> None:
        self.provider = "fallback"
        self.available = False
        self.anthropic_client: Optional[anthropic.Anthropic] = None
        self._openai_client = None  # carregado sob demanda

        anthropic_key = os.getenv("ANTHROPIC_API_KEY", "")
        openai_key = os.getenv("OPENAI_API_KEY", "")

        if anthropic_key:
            self.anthropic_client = anthropic.Anthropic(api_key=anthropic_key)
            self.provider = "anthropic"
            self.available = True
            logger.info(
                "Cliente Anthropic (Claude) inicializado — provedor primário ativo. "
                f"Chat: {_DEFAULT_CHAT_MODEL} | Insight: {_DEFAULT_INSIGHT_MODEL}"
            )
        elif openai_key:
            # importação adiada para não falhar se openai não estiver instalado
            try:
                from openai import OpenAI  # type: ignore[import]
                self._openai_client = OpenAI(api_key=openai_key)
                self.provider = "openai"
                self.available = True
                logger.info(f"Cliente OpenAI inicializado como fallback. Modelo: {_OPENAI_MODEL}")
            except ImportError:
                logger.warning("Pacote 'openai' não instalado — modo fallback ativo")
        else:
            logger.warning(
                "Nenhuma API key encontrada (ANTHROPIC_API_KEY / OPENAI_API_KEY). "
                "Chat em modo offline."
            )

    # ── API pública ───────────────────────────────────────────────────────────

    async def generate_response(
        self,
        user_message: str,
        emotion: str,
        confidence: float,
        conversation_history: Optional[list] = None,
    ) -> tuple[str, str]:
        """
        Gera resposta empática para o usuário.

        Retorna:
            (texto_da_resposta, nome_do_provedor)
        """
        if not self.available:
            return self._fallback_response(emotion), self.provider

        messages = list(conversation_history or [])[-12:]
        messages.append({"role": "user", "content": user_message})

        try:
            if self.provider == "anthropic" and self.anthropic_client:
                return await self._anthropic_chat(emotion, confidence, messages)

            if self.provider == "openai" and self._openai_client:
                return await self._openai_chat(emotion, confidence, messages)

        except Exception as exc:
            logger.error(f"Erro no chat com IA ({self.provider}): {exc}")

        return self._fallback_response(emotion), self.provider

    async def generate_insight(
        self,
        emotion_summary: dict,
        period: str = "hoje",
    ) -> tuple[str, str]:
        """
        Gera um insight comportamental a partir do histórico emocional.

        Retorna:
            (texto_do_insight, nome_do_provedor)
        """
        if not self.available:
            return (
                "Análise de padrões emocionais disponível quando a IA estiver configurada.",
                self.provider,
            )

        prompt = (
            f"Analise o seguinte resumo emocional do usuário {period} e gere um insight "
            "empático, construtivo e personalizado em 2 a 3 frases. Seja positivo e encorajador.\n\n"
            f"Dados: {emotion_summary}\n\n"
            "Foque em: padrões observados, sugestões práticas e pontos positivos."
        )

        try:
            if self.provider == "anthropic" and self.anthropic_client:
                response = self.anthropic_client.messages.create(
                    model=_DEFAULT_INSIGHT_MODEL,
                    max_tokens=300,
                    system=[
                        {
                            "type": "text",
                            "text": _SYSTEM_PROMPT_BASE,
                            "cache_control": {"type": "ephemeral"},
                        }
                    ],
                    messages=[{"role": "user", "content": prompt}],
                )
                text = response.content[0].text
                logger.info(
                    f"Insight gerado via Anthropic. "
                    f"Cache lido: {response.usage.cache_read_input_tokens} tokens"
                )
                return text, self.provider

            if self.provider == "openai" and self._openai_client:
                response = self._openai_client.chat.completions.create(
                    model=_OPENAI_MODEL,
                    messages=[{"role": "user", "content": prompt}],
                    max_tokens=300,
                    temperature=0.7,
                )
                return (
                    response.choices[0].message.content
                    or "Continue acompanhando seu progresso emocional.",
                    self.provider,
                )

        except Exception as exc:
            logger.error(f"Erro ao gerar insight ({self.provider}): {exc}")

        return (
            "Continue acompanhando suas emoções — o autoconhecimento é o primeiro passo!",
            self.provider,
        )

    async def generate_response_stream(
        self,
        user_message: str,
        emotion: str,
        confidence: float,
        conversation_history: Optional[list] = None,
    ) -> AsyncIterator[str]:
        """
        Versão streaming de generate_response (apenas Anthropic).
        Gerador assíncrono que emite deltas de texto conforme chegam.
        """
        if not self.available or self.provider != "anthropic" or not self.anthropic_client:
            yield self._fallback_response(emotion)
            return

        system_prompt = self._build_system_prompt(emotion, confidence)
        messages = list(conversation_history or [])[-12:]
        messages.append({"role": "user", "content": user_message})

        try:
            with self.anthropic_client.messages.stream(
                model=_DEFAULT_CHAT_MODEL,
                max_tokens=512,
                system=[
                    {
                        "type": "text",
                        "text": system_prompt,
                        "cache_control": {"type": "ephemeral"},
                    }
                ],
                messages=messages,
            ) as stream:
                for text_delta in stream.text_stream:
                    yield text_delta
        except Exception as exc:
            logger.error(f"Erro no streaming Anthropic: {exc}")
            yield self._fallback_response(emotion)

    # ── Métodos internos ──────────────────────────────────────────────────────

    def _build_system_prompt(self, emotion: str, confidence: float) -> str:
        """Combina o prompt base (cacheável) com contexto dinâmico da sessão."""
        confidence_pct = round(confidence * 100, 1)
        dynamic_context = (
            f"\n\n## Contexto desta conversa\n"
            f"Emoção detectada: **{emotion}** (confiança: {confidence_pct}%)\n"
            "Use esse contexto para personalizar sua resposta, sem soar técnico."
        )
        return _SYSTEM_PROMPT_BASE + dynamic_context

    async def _anthropic_chat(
        self,
        emotion: str,
        confidence: float,
        messages: list,
    ) -> tuple[str, str]:
        """Chama a API Anthropic com prompt caching no system prompt."""
        system_prompt = self._build_system_prompt(emotion, confidence)

        response = self.anthropic_client.messages.create(  # type: ignore[union-attr]
            model=_DEFAULT_CHAT_MODEL,
            max_tokens=512,
            system=[
                {
                    "type": "text",
                    "text": system_prompt,
                    "cache_control": {"type": "ephemeral"},
                }
            ],
            messages=messages,
        )

        text = response.content[0].text
        cache_read = response.usage.cache_read_input_tokens
        cache_written = response.usage.cache_creation_input_tokens
        logger.info(
            f"Resposta Anthropic gerada. "
            f"Cache lido: {cache_read} tok | Cache escrito: {cache_written} tok"
        )
        return text, self.provider

    async def _openai_chat(
        self,
        emotion: str,
        confidence: float,
        messages: list,
    ) -> tuple[str, str]:
        """Chama a API OpenAI como fallback."""
        system_prompt = self._build_system_prompt(emotion, confidence)
        formatted = [{"role": "system", "content": system_prompt}] + messages

        response = self._openai_client.chat.completions.create(
            model=_OPENAI_MODEL,
            messages=formatted,
            max_tokens=512,
            temperature=0.8,
        )
        text = response.choices[0].message.content or self._fallback_response(emotion)
        logger.info("Resposta OpenAI gerada (fallback).")
        return text, self.provider

    def _fallback_response(self, emotion: str) -> str:
        """Resposta offline quando nenhuma API key está disponível."""
        fallbacks: dict[str, str] = {
            "happy": "Que energia incrível você está transmitindo! O YumePet está adorando!",
            "sad": "Estou aqui com você. Momentos difíceis passam, e você não está sozinho(a).",
            "angry": "Respira fundo comigo. Um passo de cada vez — tudo vai se resolver.",
            "anxious": "Você está seguro(a) agora. Vamos respirar juntos: inspira 4s, expira 4s.",
            "neutral": "Como você está se sentindo hoje? Estou aqui para conversar!",
            "surprised": "O que aconteceu? Conta pra mim!",
            "disgusted": "Parece que algo não foi legal. Quer conversar sobre isso?",
            "fearful": "Não há nada a temer agora. Estou aqui, do seu lado.",
        }
        return fallbacks.get(emotion, "Estou aqui com você.")


# Instância singleton usada pelos routers
ai_chat_service = AIChatService()
