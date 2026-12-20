"use client";

import { memo, useState } from "react";
import { getNodeDimensions, getPortPoint, type Side } from "@/lib/flowchart-layout";
import type { FlowNode } from "@/types/algo";

interface FlowchartNodeProps {
  node: FlowNode;
  ariaLabel: string;
  isSelected: boolean;
  isConnectTarget: boolean;
  isConnectSource: boolean;
  isConnecting: boolean;
  snappedPortSide?: Side | null;
  onPointerDown: (e: React.PointerEvent<SVGGElement>, node: FlowNode) => void;
  onSelect: (nodeId: string) => void;
  onHandlePointerDown: (
    e: React.PointerEvent<SVGGElement>,
    node: FlowNode,
    side: Side,
  ) => void;
  onNodePointerEnter: (nodeId: string) => void;
  onNodePointerLeave: (nodeId: string) => void;
  onDoubleClick: (nodeId: string) => void;
}

function wrapText(text: string, maxChars: number): string[] {
  const trimmed = text.trim() || " ";
  const explicitLines = trimmed.split(/\n/);
  if (explicitLines.length > 1) {
    return explicitLines.slice(0, 3);
  }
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
  if (lines.length === 2 && lines[1].length > maxChars + 4) {
    lines[1] = `${lines[1].slice(0, maxChars + 3)}…`;
  }
  return lines;
}

const PORT_SIDES: Side[] = ["top", "right", "bottom", "left"];

function buildShapeElement(
  node: FlowNode,
  pad: number,
  props: React.SVGProps<SVGRectElement | SVGPolygonElement>,
) {
  const dim = getNodeDimensions(node);
  const hw = dim.halfW + pad;
  const hh = dim.halfH + pad;

  switch (node.type) {
    case "start":
    case "end":
      return (
        <rect
          x={node.x - hw}
          y={node.y - hh}
          width={hw * 2}
          height={hh * 2}
          rx={hh}
          ry={hh}
          {...(props as React.SVGProps<SVGRectElement>)}
        />
      );
    case "io": {
      const skew = 16;
      const points = [
        `${node.x - hw + skew},${node.y - hh}`,
        `${node.x + hw},${node.y - hh}`,
        `${node.x + hw - skew},${node.y + hh}`,
        `${node.x - hw},${node.y + hh}`,
      ].join(" ");
      return (
        <polygon
          points={points}
          strokeLinejoin="round"
          {...(props as React.SVGProps<SVGPolygonElement>)}
        />
      );
    }
    case "condition": {
      const points = [
        `${node.x},${node.y - hh}`,
        `${node.x + hw},${node.y}`,
        `${node.x},${node.y + hh}`,
        `${node.x - hw},${node.y}`,
      ].join(" ");
      return (
        <polygon
          points={points}
          strokeLinejoin="round"
          {...(props as React.SVGProps<SVGPolygonElement>)}
        />
      );
    }
    case "process":
    default:
      return (
        <rect
          x={node.x - hw}
          y={node.y - hh}
          width={hw * 2}
          height={hh * 2}
          rx={8 + (pad > 0 ? 3 : 0)}
          ry={8 + (pad > 0 ? 3 : 0)}
          {...(props as React.SVGProps<SVGRectElement>)}
        />
      );
  }
}

export const FlowchartNode = memo(function FlowchartNode({
  node,
  ariaLabel,
  isSelected,
  isConnectTarget,
  isConnectSource,
  isConnecting,
  snappedPortSide = null,
  onPointerDown,
  onSelect,
  onHandlePointerDown,
  onNodePointerEnter,
  onNodePointerLeave,
  onDoubleClick,
}: FlowchartNodeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const dim = getNodeDimensions(node);

  const isActiveHighlight = isSelected || isConnectSource || isConnectTarget;
  const strokeColor = isActiveHighlight
    ? "var(--accent)"
    : isHovered
      ? "var(--text-muted)"
      : "var(--border-hover)";
  const strokeWidth = isActiveHighlight ? 2 : 1.5;

  const isWideScript = /[\u0600-\u06ff]/.test(node.text);
  const maxChars =
    node.type === "condition" ? (isWideScript ? 18 : 20) : isWideScript ? 24 : 26;
  const lines = wrapText(node.text, maxChars);

  const showHandles = isHovered || isSelected || isConnecting || isConnectTarget;

  return (
    <g
      data-node-id={node.id}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onPointerEnter={() => {
        setIsHovered(true);
        onNodePointerEnter(node.id);
      }}
      onPointerLeave={() => {
        setIsHovered(false);
        onNodePointerLeave(node.id);
      }}
      onPointerDown={(e) => onPointerDown(e, node)}
      onClick={(e) => {
        e.stopPropagation();
        if (!isConnecting) {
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
      {/* Invisible expanded hover bridge so moving from shape to any handle never drops hover */}
      <rect
        x={node.x - dim.halfW - 18}
        y={node.y - dim.halfH - 18}
        width={dim.width + 36}
        height={dim.height + 36}
        fill="transparent"
        pointerEvents="all"
      />

      {/* Shape-aware selection / target halo matching exact node geometry */}
      {isActiveHighlight
        ? buildShapeElement(node, 5, {
            fill: "var(--accent)",
            fillOpacity: isConnectTarget ? 0.18 : 0.12,
            stroke: "var(--accent)",
            strokeOpacity: isConnectTarget ? 0.65 : 0.35,
            strokeWidth: 1.5,
            pointerEvents: "none",
          })
        : null}

      {/* Main node shape */}
      {buildShapeElement(node, 0, {
        fill: "var(--bg-surface)",
        stroke: strokeColor,
        strokeWidth,
      })}

      {/* Node label — inherits active UI font (Plus Jakarta Sans in EN, Peyda in FA) */}
      <text
        x={node.x}
        y={node.y}
        direction={isWideScript ? "rtl" : undefined}
        textAnchor="middle"
        dominantBaseline="central"
        fill="var(--text-primary)"
        style={{ fontSize: "12.5px", fontWeight: 500, fontFamily: "inherit" }}
        className="pointer-events-none select-none"
      >
        {lines.length === 1 ? (
          lines[0]
        ) : (
          lines.map((line, i) => (
            <tspan
              key={i}
              x={node.x}
              dy={i === 0 ? `${-(lines.length - 1) * 0.62}em` : "1.28em"}
            >
              {line}
            </tspan>
          ))
        )}
      </text>

      {/* Stable connection handles with generous fixed hit areas (zero scaling jumps!) */}
      {showHandles
        ? PORT_SIDES.map((side) => {
            const pt = getPortPoint(node, side);
            const isSnappedPort = snappedPortSide === side;
            const activePort = isConnectTarget || isConnectSource || isSnappedPort;
            return (
              <g
                key={side}
                data-port-side={side}
                data-port-node={node.id}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onHandlePointerDown(e, node, side);
                }}
                onClick={(e) => e.stopPropagation()}
                className="cursor-crosshair"
              >
                {/* Fixed 24px diameter hit target so cursor never slips off */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={12}
                  fill="transparent"
                  pointerEvents="all"
                />
                {isSnappedPort ? (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={10}
                    fill="var(--accent)"
                    fillOpacity={0.2}
                    pointerEvents="none"
                  />
                ) : null}
                {/* Crisp visible port ring */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSnappedPort ? 6.5 : activePort ? 5.5 : 4.5}
                  fill={
                    isConnectSource || isSnappedPort
                      ? "var(--accent)"
                      : "var(--bg-surface)"
                  }
                  stroke="var(--accent)"
                  strokeWidth={1.75}
                />
              </g>
            );
          })
        : null}
    </g>
  );
});
