"""List Edge voices or synthesize one utterance for the Node backend."""
import asyncio
import json
import sys

import edge_tts


async def main():
    if sys.argv[1] == "--voices":
        print(json.dumps(await asyncio.wait_for(edge_tts.list_voices(), timeout=15)))
        return

    request = json.loads(sys.stdin.buffer.read())
    speech = edge_tts.Communicate(
        request["text"], request["voice"], rate=request["rate"],
        volume=request["volume"], max_retries=1,
    )
    await asyncio.wait_for(speech.save(request["file"]), timeout=60)
    if request["playWindows"]:
        from edge_playback.win32_playback import play_mp3_win32
        play_mp3_win32(request["file"])


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except asyncio.TimeoutError:
        sys.exit("Edge TTS request timed out")
    except Exception as error:
        sys.exit(str(error))
