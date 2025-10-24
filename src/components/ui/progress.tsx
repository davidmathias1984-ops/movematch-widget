import * as React from "react";
export const Progress = ({ value = 0 }: { value?: number }) => (
  <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
    <div className="h-full bg-black" style={{ width: `${Math.min(Math.max(value,0),100)}%` }} />
  </div>
);