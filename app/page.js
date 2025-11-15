"use client";
import { useSearchParams } from "next/navigation";
import { CopilotSidebar, CopilotDevConsole, useChatContext } from "@copilotkit/react-ui";
import { NutrientViewer } from "@/components/NutrientViewer";
import { useEffect, useState } from "react";
import { useFrontendTool } from "@copilotkit/react-core"; 

const NOTES_STORAGE_KEY = "copilot-notes";

const HiddenChatToggleButton = () => null;

function PinnedSidebarHeader() {
  const { labels } = useChatContext();

  return (
    <div className="copilotKitHeader copilotKitHeaderPinned">
      <div>{labels.title}</div>
      <div className="copilotKitHeaderControls">
        <CopilotDevConsole />
        <span className="copilotKitPinnedBadge">Pinned</span>
      </div>
    </div>
  );
}

export default function Home() {
  const searchParams = useSearchParams();
  const pdfUrl = searchParams.get("paper")?.trim() ?? "";
  const [todos, setTodos] = useState([
    "Take a note of the information you see on the screen",
  ]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      const saved = window.sessionStorage.getItem(NOTES_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setTodos(parsed);
          return;
        }
      }
      window.sessionStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(todos));
    } catch (error) {
      console.warn("[notes] Unable to load notes from session storage", error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      window.sessionStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(todos));
    } catch (error) {
      console.warn("[notes] Unable to persist notes to session storage", error);
    }
  }, [todos]);

  useFrontendTool({
    name: "Notes",
    description: "Add to notes section",
    parameters: [
      {
        name: "note",
        type: "string",
        description: "The note to add to the notes section",
        required: true,
      },
    ],
    handler: async ({ note }) => {
      const trimmed = note?.trim();
      if (!trimmed) {
        return;
      }

      setTodos((prev) => {
        const next = [...prev, trimmed];

        if (typeof window !== "undefined") {
          try {
            window.sessionStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(next));
          } catch (error) {
            console.warn("[notes] Unable to persist notes to session storage", error);
          }
        }

        return next;
      });
    },
  });


  return (
    <CopilotSidebar
      defaultOpen={true}
      clickOutsideToClose={false}
      hitEscapeToClose={false}
      shortcut=""
      Header={PinnedSidebarHeader}
      Button={HiddenChatToggleButton}
      instructions={
        "You are assisting the user as best as you can. Answer in the best way possible given the data you have."
      }
      labels={{
        title: "reLearn",
        initial: "Hi! 👋 How can I assist you today?",
      }}
    >
      <div className="workspace-shell">
        <main className="nutrient-page hover-reveal-target">
          <NutrientViewer documentUrl={pdfUrl} />
        </main>
        <ul className="hover-reveal-panel">
          {todos.map((todo, index) => (
            <li key={index}>{todo}</li>
          ))}
        </ul>
      </div>
    </CopilotSidebar>
  );
}
