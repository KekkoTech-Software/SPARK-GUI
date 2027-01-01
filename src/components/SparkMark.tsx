import sparkIcon from "../assets/spark-icon.png";

interface SparkMarkProps {
  size?: number;
}

export function SparkMark({ size = 32 }: SparkMarkProps) {
  return (
    <img
      src={sparkIcon}
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
      style={{
        borderRadius: Math.round(size * 0.22),
        display: "block",
        flexShrink: 0,
      }}
    />
  );
}
