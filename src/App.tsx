/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Toaster } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";
import VideoStudio from "./components/VideoStudio";

export default function App() {
  return (
    <TooltipProvider>
      <main className="min-h-screen bg-studio-bg text-studio-text selection:bg-orange-500/30">
        <VideoStudio />
      </main>
      <Toaster position="bottom-right" richColors theme="dark" />
    </TooltipProvider>
  );
}
