import { useEffect, useState } from 'react'

function Camera({ videoRef }) {
  const [status, setStatus] = useState('idle')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    let stream

    async function startCamera() {
      setStatus('requesting')
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false,
        })

        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
        setStatus('streaming')
      } catch (error) {
        setStatus('error')
        setErrorMessage(error.message)
      }
    }

    startCamera()

    return () => {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  return (
    <div className="camera-container">
      <video ref={videoRef} autoPlay playsInline muted className="camera-video" />

      {status !== 'streaming' && (
        <div className="camera-overlay-message">
          {status === 'requesting' && <p>Requesting camera access…</p>}
          {status === 'error' && (
            <>
              <p>Could not access camera.</p>
              <p className="camera-error-detail">{errorMessage}</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default Camera
