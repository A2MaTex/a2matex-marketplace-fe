import { useState } from "react";
import { Button } from "@/common/components/ui";
import frame from "../../../components/layout/AdminPage.module.css";

const DEFAULT_LIMIT = 4096;

export default function BoundedJsonInspector({ value, limit = DEFAULT_LIMIT }) {
  const [expanded, setExpanded] = useState(false);
  const serialized = JSON.stringify(value, null, 2);
  const truncated = serialized.length > limit;
  const visible = truncated && !expanded ? `${serialized.slice(0, limit)}\n…` : serialized;
  return (
    <div className={frame.stackLg}>
      <pre className={frame.pre}>{visible}</pre>
      {truncated ? (
        <Button size="sm" variant="ghost" onClick={() => setExpanded((v) => !v)}>
          {expanded ? "Show less" : `Show all (${serialized.length.toLocaleString("en")} characters)`}
        </Button>
      ) : null}
    </div>
  );
}
