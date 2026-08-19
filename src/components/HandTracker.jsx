import { useEffect, useRef, useState } from 'react'
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'

const WASM_BASE_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.0.1/wasm'
const MODEL_ASSET_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task'
const INDEX_FINGERTIP_LANDMARK = 8

const CURVE_IDS = Array.from({ length: 12 }, (_, i) => `curve-${i + 1}`)
const PATH_SAMPLE_COUNT = 24
const PROXIMITY_THRESHOLD_PX = 18
const POSITION_SMOOTHING = 0.18
const MOVEMENT_DEAD_ZONE_PX = 1.5

// The camera feed is shown with object-fit: cover + a horizontal mirror flip.
// This reproduces that same math so a normalized landmark (0-1 range) lands
// on the exact screen pixel the user sees their fingertip at.
function mapNormalizedToScreenPoint(normX, normY, video) {
  const videoWidth = video.videoWidth
  const videoHeight = video.videoHeight
  if (!videoWidth || !videoHeight) return null

  const viewportWidth = window.innerWidth
  const viewportHeight = window.innerHeight

  const scale = Math.max(viewportWidth / videoWidth, viewportHeight / videoHeight)
  const displayWidth = videoWidth * scale
  const displayHeight = videoHeight * scale
  const offsetX = (viewportWidth - displayWidth) / 2
  const offsetY = (viewportHeight - displayHeight) / 2

  const rawX = offsetX + normX * displayWidth
  const rawY = offsetY + normY * displayHeight

  return { x: viewportWidth - rawX, y: rawY }
}

function screenPointToSvgPoint(svg, screenX, screenY) {
  const ctm = svg.getScreenCTM()
  if (!ctm) return null
  const point = svg.createSVGPoint()
  point.x = screenX
  point.y = screenY
  const transformed = point.matrixTransform(ctm.inverse())
  return { x: transformed.x, y: transformed.y }
}

function svgPointToScreenPoint(svg, ctm, localX, localY) {
  const point = svg.createSVGPoint()
  point.x = localX
  point.y = localY
  const transformed = point.matrixTransform(ctm)
  return { x: transformed.x, y: transformed.y }
}

function samplePathPoints(pathEl, sampleCount) {
  const length = pathEl.getTotalLength()
  const points = []
  for (let i = 0; i <= sampleCount; i += 1) {
    const point = pathEl.getPointAtLength((length * i) / sampleCount)
    points.push({ x: point.x, y: point.y })
  }
  return points
}

function distance(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

function HandTracker({ videoRef, svgRef, onFingertipChange, onActiveCurveChange }) {
  const landmarkerRef = useRef(null)
  const rafRef = useRef(null)
  const lastVideoTimeRef = useRef(-1)
  const pathSamplesRef = useRef(null)
  const [status, setStatus] = useState('loading')
  const [debugInfo, setDebugInfo] = useState('No hand detected')

  useEffect(() => {
    let cancelled = false

    function ensurePathSamplesCached() {
      if (pathSamplesRef.current) return
      const svg = svgRef.current
      if (!svg) return

      const samples = {}
      let allFound = true
      CURVE_IDS.forEach((id) => {
        const pathEl = document.getElementById(id)
        if (!pathEl) {
          allFound = false
          return
        }
        samples[id] = samplePathPoints(pathEl, PATH_SAMPLE_COUNT)
      })

      if (allFound) {
        pathSamplesRef.current = samples
      }
    }

    function findClosestCurve(svg, fingertipScreenPoint) {
      ensurePathSamplesCached()
      const samples = pathSamplesRef.current
      if (!samples) return null

      const ctm = svg.getScreenCTM()
      if (!ctm) return null

      let closestId = null
      let closestDistance = Infinity

      CURVE_IDS.forEach((id) => {
        const localPoints = samples[id]
        for (const localPoint of localPoints) {
          const screenPoint = svgPointToScreenPoint(svg, ctm, localPoint.x, localPoint.y)
          const d = distance(screenPoint, fingertipScreenPoint)
          if (d < closestDistance) {
            closestDistance = d
            closestId = id
          }
        }
      })

      return closestDistance <= PROXIMITY_THRESHOLD_PX ? closestId : null
    }

    function detectLoop() {
      const video = videoRef.current
      const landmarker = landmarkerRef.current
      const svg = svgRef.current

      if (
        video &&
        landmarker &&
        svg &&
        video.readyState >= 2 &&
        video.currentTime !== lastVideoTimeRef.current
      ) {
        lastVideoTimeRef.current = video.currentTime
        const result = landmarker.detectForVideo(video, performance.now())

        if (result.landmarks && result.landmarks.length > 0) {
          const tip = result.landmarks[0][INDEX_FINGERTIP_LANDMARK]
          const screenPoint = mapNormalizedToScreenPoint(tip.x, tip.y, video)

          if (screenPoint) {
            const svgPoint = screenPointToSvgPoint(svg, screenPoint.x, screenPoint.y)
            onFingertipChange(svgPoint)

            const activeCurveId = findClosestCurve(svg, screenPoint)
            onActiveCurveChange(activeCurveId)

            setDebugInfo(
              `x: ${tip.x.toFixed(2)}, y: ${tip.y.toFixed(2)} | active: ${activeCurveId ?? 'none'}`,
            )
          }
        } else {
          onFingertipChange(null)
          onActiveCurveChange(null)
          setDebugInfo('No hand detected')
        }
      }

      rafRef.current = requestAnimationFrame(detectLoop)
    }

    async function setup() {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM_BASE_URL)
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_ASSET_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 1,
        })

        if (cancelled) {
          landmarker.close()
          return
        }

        landmarkerRef.current = landmarker
        setStatus('ready')
        detectLoop()
      } catch (error) {
        setStatus('error')
        console.error('Hand Landmarker failed to load:', error)
      }
    }

    setup()

    return () => {
      cancelled = true
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
      }
      if (landmarkerRef.current) {
        landmarkerRef.current.close()
        landmarkerRef.current = null
      }
    }
  }, [videoRef, svgRef, onFingertipChange, onActiveCurveChange])

  return (
    <div className="hand-tracker-debug">
      <p>Hand tracking: {status}</p>
      <p>{debugInfo}</p>
    </div>
  )
}

export default HandTracker
