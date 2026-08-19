function PrincessNode({ cx, cy, color, isActive }) {
  return (
    <g className={`princess-node${isActive ? " active" : ""}`}>
      <circle className="princess-node-ring" cx={cx} cy={cy} r={10} />
      <circle className="princess-node-core" cx={cx} cy={cy} r={4} style={{ fill: color }} />
    </g>
  );
}

export default PrincessNode;
