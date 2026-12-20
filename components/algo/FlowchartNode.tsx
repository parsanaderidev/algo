"use client";

import { memo } from "react";
import { NODE_DIMENSIONS, getPortPoint, type Side } from "@/lib/flowchart-layout";
import type { FlowNode } from "@/types/algo";

interface FlowchartNodeProps {
  node: FlowNode;
  ariaLabel: string;
  isSelected: boolean;
  isConnectSource: boolean;
  isConnecting: boolean;
  onPointerDown: (e: React.PointerEvent<SVGGElement>, node: FlowNode) => void;
  onSelect: (nodeId: string) => void;
  onPortClick: (nodeId: string) => void;
  onDoubleClick: (nodeId: string) => void;
}

function wrapText(text: string, maxChars: number): string[] {
  const trimmed = text.trim() || " ";
  if (trimmed.length <= maxChars) return [trimmed];

  const words = trimmed.split(/\s+/);
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    if ((current + " " + word).trim().length <= maxChars) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
    if (lines.length === 2) break;
  }
  if (current && lines.length < 2) {
    lines.push(current);
  }
  if (lines.length === 2 && lines[1].length > maxChars) {
    lines[1] = `${lines[1].slice(0, maxChars - 1)}…`;
  }
  return lines;
}

const PORT_SIDES: Side[] = ["top", "right", "bottom", "left"];

export const FlowchartNode = memo(function FlowchartNode({
  node,
  ariaLabel,
  isSelected,
  isConnectSource,
  isConnecting,
  onPointerDown,
  onSelect,
  onPortClick,
  onDoubleClick,
}: FlowchartNodeProps) {
  const dim = NODE_DIMENSIONS[node.type];
  const strokeColor = isConnectSource
    ? "var(--accent)"
    : isSelected
      ? "var(--accent)"
      : "var(--border-hover)";
  const strokeWidth = isSelected || isConnectSource ? 2 : 1.5;
  const maxChars = node.type === "condition" ? 15 : 19;
  const lines = wrapText(node.text, maxChars);

  const renderShape = () => {
    switch (node.type) {
      case "start":
      case "end":
        return (
          <rect
            x={node.x - dim.halfW}
            y={node.y - dim.halfH}
            width={dim.width}
            height={dim.height}
            rx={dim.halfH}
            ry={dim.halfH}
            fill="var(--bg-surface)"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
        );
      case "io": {
        const skew = 16;
        const points = [
          `${node.x - dim.halfW + skew},${node.y - dim.halfH}`,
          `${node.x + dim.halfW},${node.y - dim.halfH}`,
          `${node.x + dim.halfW - skew},${node.y + dim.halfH}`,
          `${node.x - dim.halfW},${node.y + dim.halfH}`,
        ].join(" ");
        return (
          <polygon
            points={points}
            fill="var(--bg-surface)"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      }
      case "condition": {
        const points = [
          `${node.x},${node.y - dim.halfH}`,
          `${node.x + dim.halfW},${node.y}`,
          `${node.x},${node.y + dim.halfH}`,
          `${node.x - dim.halfW},${node.y}`,
        ].join(" ");
        return (
          <polygon
            points={points}
            fill="var(--bg-surface)"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
        );
      }
      case "process":
      default:
        return (
          <rect
            x={node.x - dim.halfW}
            y={node.y - dim.halfH}
            width={dim.width}
            height={dim.height}
            rx={6}
            ry={6}
            fill="var(--bg-surface)"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
          />
        );
    }
  };

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onPointerDown={(e) => onPointerDown(e, node)}
      onClick={(e) => {
        e.stopPropagation();
        if (isConnecting && !isConnectSource) {
          onPortClick(node.id);
        } else {
          onSelect(node.id);
        }
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onDoubleClick(node.id);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(node.id);
        }
      }}
      className="cursor-grab outline-none active:cursor-grabbing"
    >
      {isSelected || isConnectSource ? (
        <g opacity={0.14}>
          <rect
            x={node.x - dim.halfW - 4}
            y={node.y - dim.halfH - 4}
            width={dim.width + 8}
            height={dim.height + 8}
            rx={node.type === "start" || node.type === "end" ? dim.halfH + 4 : 10}
            fill="var(--accent)"
          />
        </g>
      ) : null}

      {renderShape()}

      <text
        x={node.x}
        y={node.y}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--text-primary)"
        className="pointer-events-none select-none font-mono text-[12px] font-medium"
      >
        {lines.length === 1 ? (
          lines[0]
        ) : (
          <>
            <tspan x={node.x} dy="-0.55em">
              {lines[0]}
            </tspan>
            <tspan x={node.x} dy="1.25em">
              {lines[1]}
            </tspan>
          </>
        )}
      </text>

      {(isSelected || isConnecting) &&
        PORT_SIDES.map((side) => {
          const pt = getPortPoint(node, side);
          return (
            <circle
              key={side}
              cx={pt.x}
              cy={pt.y}
              r={isConnecting ? 5 : 4}
              fill={isConnectSource ? "var(--accent)" : "var(--bg-surface)"}
              stroke="var(--accent)"
              strokeWidth={1.5}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onPortClick(node.id);
              }}
              className="cursor-crosshair transition-transform hover:scale-125"
            />
          );
        })}
    </g>
  );
});
