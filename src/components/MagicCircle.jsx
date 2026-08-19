import circleReference from "../assets/exact_circle_transparent.svg";
import individualPrincesses from "../princes_images/Individual_princess.png";
import completedCircle from "../princes_images/princess_final_image.png";
import princesses from "../data/princesses";

const VIEW_SIZE = 400;
// Position and size of the reference artwork in the 400 × 400 SVG canvas.
// Increase IMAGE_SIZE to enlarge it; increase CIRCLE_X to move it right.
const IMAGE_SIZE = 160;
const CIRCLE_X = 300;
const CIRCLE_Y = 200;
const IMAGE_X = CIRCLE_X - IMAGE_SIZE / 2;
const IMAGE_Y = CIRCLE_Y - IMAGE_SIZE / 2;

const CENTER_X = CIRCLE_X;
const CENTER_Y = CIRCLE_Y;

// Measured from the centre of exact_circle_transparent.svg at IMAGE_SIZE = 160.
// Odd-hour targets sit in the large outer circles; even-hour targets sit in
// the six smaller inner circles.
const OUTER_TARGET_R = 56;
const INNER_TARGET_R = 20;
// The visible portrait sits inside each circle printed on the reference art.
// The invisible hit area is slightly larger for comfortable tapping.
const VISIBLE_CIRCLE_R = 11;
const HIT_TARGET_R = 13;

// Individual_princess.png is a fixed 4 × 3 sheet of circular portraits.
const PORTRAIT_COLUMNS = 4;
const PORTRAIT_CELL_SIZE = 1002;
const PORTRAIT_SOURCE_WIDTH = 4007;
const PORTRAIT_SOURCE_HEIGHT = 3008;

// Crop the circular artwork out of the square completion image before showing it.
// princess_final_image.png is 2048 × 2048.
// The actual magic circle inside it is approximately 1900 px in diameter.
const COMPLETED_SOURCE_SIZE = 2048;
const COMPLETED_SOURCE_CIRCLE_DIAMETER = 1900;

const COMPLETED_SCALE =
  IMAGE_SIZE / COMPLETED_SOURCE_CIRCLE_DIAMETER;

const COMPLETED_IMAGE_SIZE =
  COMPLETED_SOURCE_SIZE * COMPLETED_SCALE;

  // Fine-tune the completed image position.
// +X = move right, -X = move left
// +Y = move down, -Y = move up
const COMPLETED_OFFSET_X = -0.3;
const COMPLETED_OFFSET_Y = 2.5;

const COMPLETED_IMAGE_X =
  CIRCLE_X - (COMPLETED_SOURCE_SIZE / 2) * COMPLETED_SCALE +
  COMPLETED_OFFSET_X;

const COMPLETED_IMAGE_Y =
  CIRCLE_Y - (COMPLETED_SOURCE_SIZE / 2) * COMPLETED_SCALE +
  COMPLETED_OFFSET_Y;
const COMPLETION_SPARKLES = Array.from({ length: 30 }, (_, index) => {
  const angle = index * 47;
  const radius = 10 + ((index * 19) % 72);
  const point = polarPoint(radius, angle);
  return {
    ...point,
    r: index % 4 === 0 ? 2 : 1.1,
    delay: (index % 10) * 0.11,
  };
});

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function polarPoint(radius, angleDeg) {
  const angle = toRadians(angleDeg);
  return {
    x: CENTER_X + radius * Math.cos(angle),
    y: CENTER_Y + radius * Math.sin(angle),
  };
}

function portraitSpritePosition(target) {
  const portraitDiameter = ((target.circleSize ?? VISIBLE_CIRCLE_R) - 1) * 2;
  const scale = portraitDiameter / PORTRAIT_CELL_SIZE;
  const portraitIndex = (target.spriteIndex ?? target.id) - 1;
  const column = portraitIndex % PORTRAIT_COLUMNS;
  const row = Math.floor(portraitIndex / PORTRAIT_COLUMNS);

  return {
    x: target.x - portraitDiameter / 2 - column * PORTRAIT_CELL_SIZE * scale,
    y: target.y - portraitDiameter / 2 - row * PORTRAIT_CELL_SIZE * scale,
    width: PORTRAIT_SOURCE_WIDTH * scale,
    height: PORTRAIT_SOURCE_HEIGHT * scale,
  };
}

// 1–12 o'clock, with the outer ring at odd hours and inner ring at even hours.
const circleTargets = princesses.map((princess, index) => {
  const hour = index + 1;
  const angle = hour * 30 - 90;
  const radius = hour % 2 === 1 ? OUTER_TARGET_R : INNER_TARGET_R;
  const position = polarPoint(radius, angle);
  return {
    ...princess,
    hour,
    x: position.x + princess.xOffset,
    y: position.y + princess.yOffset,
  };
});

function MagicCircle({ svgRef, fingertip, activeCurveId, revealedCircles, onReveal }) {
  const isComplete = princesses.every((princess) => revealedCircles[princess.curveId]);

  return (
    <svg
      ref={svgRef}
      className="magic-circle"
      viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        {circleTargets.map((target) => (
          <clipPath key={target.curveId} id={`portrait-clip-${target.id}`}>
            <circle
              cx={target.x}
              cy={target.y}
              r={(target.circleSize ?? VISIBLE_CIRCLE_R) - 1}
            />
          </clipPath>
        ))}
        <clipPath id="completed-circle-clip">
          <circle cx={CIRCLE_X} cy={CIRCLE_Y} r={IMAGE_SIZE / 2} />
        </clipPath>
      </defs>
      <image
        className="magic-circle-reference"
        href={circleReference}
        x={IMAGE_X}
        y={IMAGE_Y}
        width={IMAGE_SIZE}
        height={IMAGE_SIZE}
        preserveAspectRatio="xMidYMid meet"
      />

      <g className="magic-circle-curves">
        {circleTargets.map((target) => {
          const isActive = target.curveId === activeCurveId;
          const isRevealed = revealedCircles[target.curveId];
          return (
            <g
              key={target.curveId}
              className={`princess-circle${isRevealed ? " revealed" : ""}${
                isActive ? " active" : ""
              }`}
            >
              <circle
                className="princess-circle-frame"
                cx={target.x}
                cy={target.y}
                r={target.circleSize ?? VISIBLE_CIRCLE_R}
              />
              {isRevealed && (
                <g
                  className="princess-portrait"
                  clipPath={`url(#portrait-clip-${target.id})`}
                  aria-label={`${target.name} revealed`}
                >
                  <image
                    href={individualPrincesses}
                    {...portraitSpritePosition(target)}
                  />
                </g>
              )}
              <circle
                id={target.curveId}
                className="princess-circle-hit"
                cx={target.x}
                cy={target.y}
                r={HIT_TARGET_R}
                role="button"
                tabIndex="0"
                aria-label={`Reveal ${target.name}`}
                onPointerDown={(event) => {
                  event.preventDefault();
                  onReveal(target.curveId);
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onReveal(target.curveId);
                  }
                }}
              />
            </g>
          );
        })}
      </g>

      {isComplete && (
        <>
          <image
            className="completed-magic-circle"
            href={completedCircle}
            x={COMPLETED_IMAGE_X}
            y={COMPLETED_IMAGE_Y}
            width={COMPLETED_IMAGE_SIZE}
            height={COMPLETED_IMAGE_SIZE}
            clipPath="url(#completed-circle-clip)"
          />
          <g className="completion-sparkles" aria-hidden="true">
            {COMPLETION_SPARKLES.map((sparkle, index) => (
              <circle
                key={index}
                className="completion-sparkle"
                cx={sparkle.x}
                cy={sparkle.y}
                r={sparkle.r}
                style={{ animationDelay: `${sparkle.delay}s` }}
              />
            ))}
          </g>
        </>
      )}

      {fingertip && (
        <circle className="fingertip-dot" cx={fingertip.x} cy={fingertip.y} r={0.5} />
      )}
    </svg>
  );
}

export default MagicCircle;
