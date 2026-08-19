import { useRef, useState } from 'react'
import Camera from './components/Camera'
import MagicCircle from './components/MagicCircle'
import HandTracker from './components/HandTracker'
import princesses from './data/princesses'

function App() {
  const videoRef = useRef(null)
  const svgRef = useRef(null)
  const [fingertip, setFingertip] = useState(null)
  const [activeCurveId, setActiveCurveId] = useState(null)
  const [revealedCircles, setRevealedCircles] = useState({})

  const activePrincess = princesses.find((princess) => princess.curveId === activeCurveId) ?? null
  const nextPrincess = princesses.find((princess) => !revealedCircles[princess.curveId])

  function revealCircle(curveId) {
    // A circle is unlocked only after every princess before it has appeared.
    if (!nextPrincess || curveId !== nextPrincess.curveId) return

    setActiveCurveId(curveId)
    setRevealedCircles((current) =>
      current[curveId] ? current : { ...current, [curveId]: true },
    )
  }

  function handleActiveCurveChange(curveId) {
    if (curveId) {
      revealCircle(curveId)
    } else {
      setActiveCurveId(null)
    }
  }

  return (
    <>
      <Camera videoRef={videoRef} />
      <div className="vignette-overlay" />
      <MagicCircle
        svgRef={svgRef}
        fingertip={fingertip}
        activeCurveId={activeCurveId}
        revealedCircles={revealedCircles}
        onReveal={revealCircle}
      />
      <HandTracker
        videoRef={videoRef}
        svgRef={svgRef}
        onFingertipChange={setFingertip}
        onActiveCurveChange={handleActiveCurveChange}
      />
      {activePrincess && (
        <div key={activePrincess.id} className="princess-caption">
          {activePrincess.name}
        </div>
      )}
      <button
        className="reset-discoveries"
        type="button"
        onClick={() => setRevealedCircles({})}
      >
        Reset
      </button>
    </>
  )
}

export default App
