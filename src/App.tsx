import React from "react";
import MoveMatchWidget from "./MoveMatchWidget";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="w-full max-w-3xl">
        <MoveMatchWidget />
      </div>
    </div>
  );
}