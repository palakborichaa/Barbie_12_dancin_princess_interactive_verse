const SPARKLE_OFFSETS = [
  { angle: 10, radius: 16 },
  { angle: 80, radius: 20 },
  { angle: 140, radius: 14 },
  { angle: 200, radius: 22 },
  { angle: 260, radius: 15 },
  { angle: 320, radius: 19 },
];

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function Sparkles({ cx, cy }) {
  return (
    <g className="sparkles">
      {SPARKLE_OFFSETS.map((offset, index) => {
        const angle = toRadians(offset.angle);
        const x = cx + offset.radius * Math.cos(angle);
        const y = cy + offset.radius * Math.sin(angle);
        return (
          <circle
            key={index}
            className="sparkle"
            cx={x}
            cy={y}
            r={1.6}
            style={{ animationDelay: `${index * 0.15}s` }}
          />
        );
      })}
    </g>
  );
}

export default Sparkles;
