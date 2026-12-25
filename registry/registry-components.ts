import type { Registry } from "./schema";

export const component: Registry = [
  {
    name: "ai-prompt",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "@base-ui/react"],
    registryDependencies: ["textarea"],
    files: [
      {
        path: "components/kokonutui/ai-prompt.tsx",
        type: "registry:component",
      },
      {
        path: "hooks/use-auto-resize-textarea.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "command-button",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/command-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "card-flip",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/card-flip.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "smooth-drawer",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "vaul"],
    registryDependencies: ["button"],
    files: [
      {
        path: "components/kokonutui/smooth-drawer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "halftone-background",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/halftone-background.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "shape-hero",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/shape-hero.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-text-loading",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/ai-text-loading.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "carousel-cards",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/carousel-cards.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "file-upload",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/file-upload.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "action-search-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/action-search-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-input-search",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "@base-ui/react"],
    registryDependencies: ["textarea"],
    files: [
      {
        path: "components/kokonutui/ai-input-search.tsx",
        type: "registry:component",
      },
      {
        path: "hooks/use-auto-resize-textarea.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "cradle-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/cradle-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "currency-transfer",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/currency-transfer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "background-paths",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/background-paths.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "dot-field",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/dot-field.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "flow-field",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/flow-field.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "topo-background",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/topo-background.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "drape-background",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/drape-background.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "apple-activity-card",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/apple-activity-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-voice",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-voice.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "smooth-tab",
    type: "registry:component",
    dependencies: ["motion", "lucide-react"],
    files: [
      {
        path: "components/kokonutui/smooth-tab.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "marking-menu",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/marking-menu.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "team-selector",
    type: "registry:component",
    dependencies: ["motion", "lucide-react"],
    files: [
      {
        path: "components/kokonutui/team-selector.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "detent-dial",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/detent-dial.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "liquid-slider",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/liquid-slider.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "signature-pad",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/signature-pad.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "switch-button",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/switch-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "pull-cord",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/pull-cord.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "tear-button",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/tear-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "bell-button",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/bell-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "bento-grid",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/bento-grid.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "hold-button",
    type: "registry:component",
    dependencies: ["class-variance-authority", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/hold-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "attract-button",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/attract-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "gradient-button",
    type: "registry:component",
    registryDependencies: ["button"],
    files: [
      {
        path: "components/kokonutui/gradient-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "v0-button",
    type: "registry:component",
    registryDependencies: ["button"],
    files: [
      {
        path: "components/kokonutui/v0-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "toolbar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/toolbar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-loading",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-loading.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-tool-approval",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-tool-approval.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-context-meter",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/ai-context-meter.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-citations",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-citations.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-diff-review",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-diff-review.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-model-selector",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-model-selector.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "card-stack",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/card-stack.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "notification-stack",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/notification-stack.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "liquid-gauge",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/liquid-gauge.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "activity-terrain",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/activity-terrain.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "receipt-printer",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/receipt-printer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "metric-card",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/metric-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "uptime-card",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/uptime-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "spending-ring",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/spending-ring.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "focal-point-picker",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/focal-point-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "photo-straighten",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/photo-straighten.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "clip-trimmer",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/clip-trimmer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "synced-transcript",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/synced-transcript.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "avatar-picker",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/avatar-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "wheel-picker",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/wheel-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "type-writer",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/type-writer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "extruded-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/extruded-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "scroll-index",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/scroll-index.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "plucked-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/plucked-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "glitch-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/glitch-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "dynamic-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/dynamic-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "particle-button",
    type: "registry:component",
    dependencies: ["class-variance-authority", "lucide-react", "motion"],
    registryDependencies: ["button"],
    files: [
      {
        path: "components/kokonutui/particle-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "now-playing",
    type: "registry:component",
    dependencies: ["class-variance-authority", "lucide-react"],
    registryDependencies: ["card", "button"],
    files: [
      {
        path: "components/kokonutui/now-playing.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "profile-dropdown",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/profile-dropdown.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "loader",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/loader.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "slide-text-button",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/slide-text-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "morphic-navbar",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/morphic-navbar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "status-island",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/status-island.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "morph-popover",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/morph-popover.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "lightbox-grid",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/lightbox-grid.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "spoiler-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/spoiler-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "stack-panel",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/stack-panel.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-autocomplete",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/ai-autocomplete.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "undo-button",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/undo-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "timezone-planner",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/timezone-planner.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "page-flip",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/page-flip.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-token-alternatives",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-token-alternatives.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-vision",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/ai-vision.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-sketch",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "perfect-freehand"],
    files: [
      {
        path: "components/kokonutui/ai-sketch.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-translate",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-translate.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-3d-model",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "three"],
    devDependencies: ["@types/three"],
    files: [
      {
        path: "components/kokonutui/ai-3d-model.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-music",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-music.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-chat",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-chat.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-reasoning",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-reasoning.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-plan",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-plan.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-todo",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-todo.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-sources",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-sources.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-suggestions",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-suggestions.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-checkpoint",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-checkpoint.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-file-tree",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-file-tree.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-terminal",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-terminal.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-stack-trace",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-stack-trace.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-test-results",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-test-results.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-tool-calls",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-tool-calls.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-checkout",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-checkout.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-connect",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-connect.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-send",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-send.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-schedule",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-schedule.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-attachment",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/ai-attachment.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-code-run",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-code-run.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-order-status",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-order-status.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-upload",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-upload.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "stacked-empty-state",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/stacked-empty-state.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "account-card",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/account-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "platform-picker",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/platform-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-post",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-post.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-handoff",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-handoff.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-branches",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-branches.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-agent-lanes",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-agent-lanes.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-inline-edit",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-inline-edit.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-composer",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/ai-composer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-message-queue",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-message-queue.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-redact",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-redact.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-memory",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-memory.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "marker-text",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/marker-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ink-background",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/ink-background.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "caustics-background",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/caustics-background.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "rain-glass-background",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/rain-glass-background.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "shadow-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/shadow-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "seat-map",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/seat-map.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "amount-pad",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/amount-pad.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "slide-to-confirm",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/slide-to-confirm.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "save-button",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/save-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "cart-button",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/cart-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "card-field",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/card-field.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "stay-picker",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/stay-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "slot-picker",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/slot-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "tip-selector",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/tip-selector.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "boarding-pass",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/boarding-pass.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "split-flap-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/split-flap-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "location-picker",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/location-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "contact-sheet",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/contact-sheet.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "promise-toast",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/promise-toast.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "inline-alert",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/inline-alert.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "save-status",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/save-status.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "empty-state",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/empty-state.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "helpful-rating",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/helpful-rating.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "balloon-text",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/balloon-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "break-glass-button",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/break-glass-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "patch-cable",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/patch-cable.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "liquid-glass-button",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/liquid-glass-button.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "lenticular-card",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/lenticular-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-image-generator",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/ai-image-generator.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-artifact",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-artifact.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-voice-agent",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-voice-agent.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-voice-mode",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-voice-mode.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-code-block",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-code-block.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-chatbot",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-chatbot.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ai-ask-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/ai-ask-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "accordion",
    type: "registry:component",
    dependencies: ["@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/accordion.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "logo-marquee",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/logo-marquee.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "globe",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/globe.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "before-after-slider",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/before-after-slider.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "animated-beam",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/animated-beam.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "how-it-works",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/how-it-works.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "3d-marquee",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/3d-marquee.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "text-marquee",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/text-marquee.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "data-table",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/data-table.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "kanban-board",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/kanban-board.tsx",
        type: "registry:component",
      },
      {
        path: "hooks/use-board-drag.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "kitchen-display",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/kitchen-display.tsx",
        type: "registry:component",
      },
      {
        path: "hooks/use-board-drag.ts",
        type: "registry:hook",
      },
    ],
  },
  {
    name: "event-calendar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/event-calendar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "agenda-calendar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/agenda-calendar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "tree-view",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/tree-view.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "org-chart",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/org-chart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "gantt-chart",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/gantt-chart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "timeline",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/timeline.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "dialog",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/dialog.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "dropdown-menu",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/dropdown-menu.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "tooltip",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/tooltip.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "context-menu",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/context-menu.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "hover-card",
    type: "registry:component",
    dependencies: ["@base-ui/react", "motion"],
    files: [
      {
        path: "components/kokonutui/hover-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "export-dialog",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/export-dialog.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "status-menu",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/status-menu.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "date-hover-card",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/date-hover-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "select",
    type: "registry:component",
    dependencies: ["lucide-react", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/select.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "role-select",
    type: "registry:component",
    dependencies: ["lucide-react", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/role-select.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "multi-select",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/multi-select.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "combobox",
    type: "registry:component",
    dependencies: ["lucide-react", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/combobox.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "faceted-filter",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/faceted-filter.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "checkbox",
    type: "registry:component",
    dependencies: ["@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/checkbox.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "checkbox-tree",
    type: "registry:component",
    dependencies: ["@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/checkbox-tree.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "radio-group",
    type: "registry:component",
    dependencies: ["motion", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/radio-group.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "payment-method-selector",
    type: "registry:component",
    dependencies: ["lucide-react", "motion", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/payment-method-selector.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "storage-plan-picker",
    type: "registry:component",
    dependencies: ["motion", "@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/storage-plan-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "toggle-switch",
    type: "registry:component",
    dependencies: ["@base-ui/react"],
    files: [
      {
        path: "components/kokonutui/toggle-switch.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "opening-hours",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/opening-hours.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "otp-input",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/otp-input.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "phone-input",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/phone-input.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "email-tag-input",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/email-tag-input.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "tag-picker",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/tag-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "color-picker",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/color-picker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "color-palette",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/color-palette.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "sidebar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/sidebar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "nested-sidebar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/nested-sidebar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "workspace-sidebar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/workspace-sidebar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "breadcrumb",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/breadcrumb.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "breadcrumb-switcher",
    type: "registry:component",
    dependencies: ["@base-ui/react", "lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/breadcrumb-switcher.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "editable-breadcrumb",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/editable-breadcrumb.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "pagination",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/pagination.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "stepper",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/stepper.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "vertical-stepper",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/vertical-stepper.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "mobile-tab-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/mobile-tab-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "curved-tab-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/curved-tab-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "collapsing-tab-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/collapsing-tab-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "line-chart",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/line-chart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "bar-chart",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/bar-chart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "drilldown-chart",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/drilldown-chart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "radar-chart",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/radar-chart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "sankey-chart",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/sankey-chart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "budget-planner",
    type: "registry:component",
    files: [
      {
        path: "components/kokonutui/budget-planner.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "number-ticker",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/number-ticker.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "rotating-text",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/rotating-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "scroll-text-reveal",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/scroll-text-reveal.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "blur-text",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/blur-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "curved-text",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/curved-text.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "ribbon-marquee",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/ribbon-marquee.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "countdown-timer",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/countdown-timer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "pomodoro-timer",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/pomodoro-timer.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "video-player",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/video-player.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "audio-player",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/audio-player.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "comment-thread",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/comment-thread.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "emoji-reactions",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/emoji-reactions.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "avatar-group",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/avatar-group.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "event-card",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/event-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "product-card",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/product-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "mini-cart",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/mini-cart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "shopping-cart",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/shopping-cart.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "review-summary",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/review-summary.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "scratch-card",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/scratch-card.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "star-rating",
    type: "registry:component",
    dependencies: ["motion"],
    files: [
      {
        path: "components/kokonutui/star-rating.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "pricing-table",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/pricing-table.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "skeleton-loader",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/skeleton-loader.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "skeleton-list",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/skeleton-list.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "image-placeholder",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/image-placeholder.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "progress-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/progress-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "download-progress",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/download-progress.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "video-progress-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/video-progress-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "announcement-bar",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/announcement-bar.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "launch-week-banner",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/launch-week-banner.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "airplane-banner",
    type: "registry:component",
    dependencies: ["lucide-react"],
    files: [
      {
        path: "components/kokonutui/airplane-banner.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "product-tour",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/product-tour.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "interactive-walkthrough",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/interactive-walkthrough.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "coach-marks",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/coach-marks.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "notification-center",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/notification-center.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "approval-queue",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/approval-queue.tsx",
        type: "registry:component",
      },
    ],
  },
  {
    name: "team-notifications",
    type: "registry:component",
    dependencies: ["lucide-react", "motion"],
    files: [
      {
        path: "components/kokonutui/team-notifications.tsx",
        type: "registry:component",
      },
    ],
  },
];
