"use client";

import { useEffect, useMemo, useRef, useState } from "react";

const SDK_SCRIPT_ID = "nutrient-web-sdk";
const SDK_SCRIPT_SRC = "/nutrient/nutrient-viewer.js";

const loadNutrientScript = () => {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Nutrient Web SDK is only available in the browser."));
  }

  if (window.NutrientViewer) {
    return Promise.resolve(window.NutrientViewer);
  }

  const existingScript = document.getElementById(SDK_SCRIPT_ID);

  if (existingScript) {
    return new Promise((resolve, reject) => {
      existingScript.addEventListener("load", () => resolve(window.NutrientViewer), {
        once: true,
      });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Failed to load Nutrient Web SDK script.")),
        { once: true },
      );
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.id = SDK_SCRIPT_ID;
    script.src = SDK_SCRIPT_SRC;
    script.async = true;
    script.defer = true;

    script.onload = () => resolve(window.NutrientViewer);
    script.onerror = () => reject(new Error("Failed to load Nutrient Web SDK script."));

    document.head.appendChild(script);
  });
};

const getSdkBaseUrl = () => {
  if (typeof window === "undefined") {
    return "/nutrient/";
  }

  return new URL("/nutrient/", window.location.origin).toString();
};

export function NutrientViewer({ documentUrl }) {
  const containerRef = useRef(null);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const baseUrl = useMemo(getSdkBaseUrl, []);

  useEffect(() => {
    const containerEl = containerRef.current;

    if (!documentUrl || !containerEl) {
      return undefined;
    }

    let active = true;
    let instance = null;
    let detachSelectionLogger = null;

    const loadViewer = async () => {
      setIsLoading(true);
      setError("");

      try {
        const NutrientViewerGlobal = await loadNutrientScript();

        if (!NutrientViewerGlobal) {
          throw new Error("Nutrient Web SDK is not available.");
        }

        if (!active || !containerEl) {
          return;
        }

        containerEl.innerHTML = "";

        instance = await NutrientViewerGlobal.load({
          container: containerEl,
          baseUrl,
          document: documentUrl,
        });

        const logSelection = (selection) => {
          const selectedText = selection?.text?.trim();
          if (selectedText) {
            console.log("[nutrient] Selected text:", selectedText);
          }
        };

        instance.addEventListener("textSelection.change", logSelection);
        detachSelectionLogger = () => {
          instance?.removeEventListener("textSelection.change", logSelection);
        };
      } catch (err) {
        if (active) {
          const message =
            err instanceof Error
              ? err.message
              : "Something went wrong while loading the document.";
          setError(message);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    loadViewer();

    return () => {
      active = false;

      if (detachSelectionLogger) {
        detachSelectionLogger();
      }

      if (instance && window?.NutrientViewer) {
        window.NutrientViewer.unload(instance);
      } else if (containerEl && window?.NutrientViewer) {
        window.NutrientViewer.unload(containerEl);
      }
    };
  }, [baseUrl, documentUrl]);

  if (!documentUrl) {
    return (
      <div className="nutrient-viewer-message">
        Provide a `paper` query parameter with a PDF URL.
      </div>
    );
  }

  return (
    <div className="nutrient-viewer-root">
      {isLoading && <div className="nutrient-viewer-message">Loading document…</div>}
      {error && (
        <div className="nutrient-viewer-message nutrient-viewer-error">
          Unable to load the PDF. {error}
        </div>
      )}
      <div
        ref={containerRef}
        className="nutrient-viewer-container"
        aria-label="Nutrient PDF viewer"
      />
    </div>
  );
}

