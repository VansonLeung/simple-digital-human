import asyncio
from typing import AsyncGenerator, Tuple

import edge_tts
from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import StreamingResponse

app = FastAPI(title="Edge TTS Bridge", version="0.1.0")

DEFAULT_VOICE = "zh-CN-XiaoxiaoNeural"
DEFAULT_FORMAT = "mp3"

# edge-tts version in use does not expose output_format args; default stream is mp3
FORMAT_MAP = {
    "mp3": "audio/mpeg",
    "wav": "audio/wav",
}


async def tts_stream(
    text: str,
    voice: str,
) -> AsyncGenerator[bytes, None]:
    """Yield audio chunks from edge-tts as they are produced."""
    communicate = edge_tts.Communicate(text=text, voice=voice)

    async for chunk in communicate.stream():
        if chunk["type"] == "audio" and chunk.get("data"):
            yield chunk["data"]


@app.get("/health")
async def health():
    return {"status": "ok"}


@app.get("/tts")
async def tts(
    text: str = Query(..., description="Text to synthesize"),
    voice: str = Query(DEFAULT_VOICE, description="Edge TTS voice name"),
    format: str = Query(DEFAULT_FORMAT, description="Audio format: wav|mp3"),
):
    fmt = format.lower()
    if fmt not in FORMAT_MAP:
        raise HTTPException(status_code=400, detail=f"Unsupported format '{format}'. Use mp3 or wav.")

    content_type = FORMAT_MAP[fmt]

    try:
        generator = tts_stream(text=text, voice=voice)
        return StreamingResponse(generator, media_type=content_type)
    except Exception as exc:  # pragma: no cover - defensive
        raise HTTPException(status_code=500, detail=str(exc)) from exc


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=5002,
        reload=False,
    )
