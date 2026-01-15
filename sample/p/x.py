import asyncio

import io
import edge_tts
from pydub import AudioSegment
import sounddevice as sd
import numpy as np

TEXT = "Hello, this is a test of in-memory Edge TTS generation."
VOICE = "en-US-GuyNeural" # Example voice, use edge-tts --list-voices to find others

async def generate_and_play_audio(text, voice):
    # 1. Create a Communicate object to interact with the TTS service
    communicate = edge_tts.Communicate(text, voice)
    
    # 2. Capture the audio data into an in-memory byte buffer (io.BytesIO)
    audio_data_bytes = b""
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_data_bytes += chunk["data"]

    # 3. Use pydub to load the audio from the in-memory buffer
    # Edge TTS typically returns MP3 data, so pydub will handle the decoding.
    try:
        audio_buffer = io.BytesIO(audio_data_bytes)
        audio_segment = AudioSegment.from_mp3(audio_buffer)

        # 4. Convert pydub AudioSegment to a numpy array for sounddevice playback
        # Ensure format is int16 (common for playback) and get sample rate
        sample_ rate = audio_segment.frame_rate
        # Convert to numpy array
        audio_np = np.array(audio_segment.get_array_of_samples())
        
        # If stereo, sounddevice expects a 2D array
        if audio_segment.channels == 2:
            audio_np = audio_np.reshape(-1, 2)
        
        # 5. Play the audio using sounddevice
        print("Playing audio in memory...")
        sd.play(audio_np, samplerate=sample_rate)
        sd.wait() # Wait until the audio is finished playing
        print("Playback finished.")

    except Exception as e:
        print(f"An error occurred during processing/playback: {e}")
        # Handle cases where dependencies might be missing (e.g., ffmpeg for pydub)

def main():
    # Run the asynchronous function
    asyncio.run(generate_and_play_audio(TEXT, VOICE))

if __name__ == "__main__":
    main()
