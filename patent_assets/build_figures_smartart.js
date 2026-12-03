const pptxgen = require("pptxgenjs");
const fs = require("fs");

let pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5 inches
pres.author = "Bartexova Patent Architecture Team";
pres.title = "Bartexova — Patent Application Editable SmartArt Technical Figures";

// Color Palette
const BG_BEIGE = "F5F2EB";     // Warm beige background
const TEXT_DARK = "0F1117";    // Slate dark text color
const CARD_BG = "1E2230";      // Container background
const CARD_HEADER = "2A3042";  // Header accent background
const PRIMARY_AMBER = "D97706";// Primary brand accent (Amber)
const CYAN_ACCENT = "0284C7";   // Secondary accent (Deep Cyan for high contrast on beige)
const PURPLE_ACCENT = "8B5CF6"; // Third accent (Violet/Purple)
const GREEN_ACCENT = "10B981";  // Success accent (Emerald)
const TEXT_WHITE = "FAFAFA";    // High contrast text
const TEXT_MUTED = "64748B";    // Muted subtitle text
const BORDER_CYAN = "38BDF8";   // Border highlight cyan
const LINE_GRAY = "475569";     // Connector line color

const FONT_TITLE = "Century Gothic";
const FONT_BODY = "Segoe UI";

function softShadow() {
  return { type: "outer", color: "000000", blur: 6, offset: 2, angle: 45, opacity: 0.35 };
}

function createSlide(title, subtitle) {
  let slide = pres.addSlide();
  slide.background = { color: BG_BEIGE };

  // Header Title Banner
  slide.addText(title, {
    x: 0.6, y: 0.4, w: 12.1, h: 0.5,
    fontFace: FONT_TITLE, fontSize: 24, bold: true, color: PRIMARY_AMBER, margin: 0
  });

  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.6, y: 0.9, w: 12.1, h: 0.3,
      fontFace: FONT_BODY, fontSize: 13, italic: true, color: CYAN_ACCENT, margin: 0
    });
  }

  // Footer
  slide.addText("Bartexova Platform — Patent Application Technical Figures & Architecture", {
    x: 0.6, y: 7.0, w: 8.0, h: 0.3,
    fontFace: FONT_BODY, fontSize: 10, color: TEXT_MUTED, margin: 0
  });

  return slide;
}

/* =========================================================================
   FIG 1 — Overall Bartexova Platform System Architecture (Hierarchy)
   ========================================================================= */
function buildFig1() {
  let s = createSlide("FIG. 1 — Overall Bartexova System Architecture", "Decoupled P2P Skill Matching, Asymmetric Trust & Real-Time Engine");

  // Root Box
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 4.4, y: 1.3, w: 4.5, h: 0.65, rectRadius: 0.1,
    fill: { color: PRIMARY_AMBER }, line: { color: TEXT_WHITE, width: 1.5 }, shadow: softShadow()
  });
  s.addText("Bartexova Peer-to-Peer Ecosystem", {
    x: 4.4, y: 1.3, w: 4.5, h: 0.65,
    fontFace: FONT_TITLE, fontSize: 16, bold: true, color: TEXT_DARK, align: "center", valign: "middle"
  });

  const columns = [
    {
      title: "Client Layer",
      color: CYAN_ACCENT,
      items: ["Capacitor 7 Android APK", "React 18 / Vite Web Portal", "Zustand State (`useStore`)", "ReviewModal (Dual Flow)", "Safe Zone Map UI", "FCM Push Listener"]
    },
    {
      title: "API & Gateway Layer",
      color: PURPLE_ACCENT,
      items: ["Node.js / Fastify Server", "Firebase Auth / OTP", "Zod Validation Schemas", "Auth Token Middleware", "CORS & Security Headers"]
    },
    {
      title: "Matching Engine",
      color: PRIMARY_AMBER,
      items: ["Title Normalization Regex", "Synonym Cluster Matrix", "Reciprocal 1:1 Matcher", "DFS 3-Way Cycle Search", "DFS 4-Way Cycle Search", "Bottleneck Score Min()"]
    },
    {
      title: "Database & Ledger",
      color: GREEN_ACCENT,
      items: ["MongoDB Atlas Database", "User Profiles & Skills", "Encrypted Safety Audits", "Public Endorsements", "Time Credit Ledger"]
    },
    {
      title: "Messaging & FCM",
      color: "EC4899",
      items: ["Firebase Admin Messaging", "Socket.IO Real-time Chat", "Background Device Wake", "Safe Zone Recommendations"]
    }
  ];

  const colWidth = 2.25;
  const gap = 0.2;
  const startX = 0.6;
  const startY = 2.4;

  columns.forEach((col, idx) => {
    const cx = startX + idx * (colWidth + gap);

    // Connector line from Root
    s.addShape(pres.shapes.LINE, {
      x: 6.65, y: 1.95, w: cx + colWidth / 2 - 6.65, h: 0.45,
      line: { color: LINE_GRAY, width: 1.5 }
    });

    // Column Header Box
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: cx, y: startY, w: colWidth, h: 0.55, rectRadius: 0.08,
      fill: { color: CARD_HEADER }, line: { color: col.color, width: 2 }, shadow: softShadow()
    });
    s.addText(col.title, {
      x: cx, y: startY, w: colWidth, h: 0.55,
      fontFace: FONT_TITLE, fontSize: 12, bold: true, color: col.color, align: "center", valign: "middle"
    });

    // Child Items Container
    col.items.forEach((item, itemIdx) => {
      const iy = startY + 0.65 + itemIdx * 0.52;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: cx, y: iy, w: colWidth, h: 0.46, rectRadius: 0.05,
        fill: { color: CARD_BG }, line: { color: "334155", width: 1 }
      });
      s.addText(item, {
        x: cx + 0.1, y: iy, w: colWidth - 0.2, h: 0.46,
        fontFace: FONT_BODY, fontSize: 11, color: TEXT_WHITE, align: "center", valign: "middle"
      });
    });
  });
}

/* =========================================================================
   FIG 2 — Multi-Party Skill Matching & Graph Cycle Sub-System (Hierarchy)
   ========================================================================= */
function buildFig2() {
  let s = createSlide("FIG. 2 — Multi-Party Skill Matching & Graph Cycle Engine", "Semantic Normalization, Synonym Matrix & DFS Loop Traversal");

  // Root Box
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 4.4, y: 1.3, w: 4.5, h: 0.65, rectRadius: 0.1,
    fill: { color: PRIMARY_AMBER }, line: { color: TEXT_WHITE, width: 1.5 }, shadow: softShadow()
  });
  s.addText("Multi-Party Matching Engine (`matchingEngine.js`)", {
    x: 4.4, y: 1.3, w: 4.5, h: 0.65,
    fontFace: FONT_TITLE, fontSize: 14, bold: true, color: TEXT_DARK, align: "center", valign: "middle"
  });

  const modules = [
    {
      title: "Text Normalization",
      color: CYAN_ACCENT,
      items: ["Lowercase String Trimming", "Strip Noise Words ('lessons', 'tutoring')", "Whitespace Collapsing", "Sanitized Skill Title Output"]
    },
    {
      title: "Synonym Cluster Matrix",
      color: PURPLE_ACCENT,
      items: ["Music (Guitar, Piano, Vocals)", "Design (UI, UX, Figma, Logo)", "Fitness (Yoga, Workout, Pilates)", "Languages (Spanish, French, German)"]
    },
    {
      title: "Weighted Scoring Hierarchy",
      color: GREEN_ACCENT,
      items: ["Exact Title Match (Score: 100)", "Substring Match (Score: 92)", "Synonym Cluster Match (Score: 85)", "Category Tag Match (Score: 80)"]
    },
    {
      title: "DFS Graph Loop Engine",
      color: "F59E0B",
      items: ["Reciprocal 1:1 Match Check", "3-Way Cycle (A -> B -> C -> A)", "4-Way Cycle (A -> B -> C -> D -> A)", "Min() Bottleneck Match Scoring"]
    }
  ];

  const colW = 2.8;
  const gap = 0.3;
  const startX = 0.65;
  const startY = 2.4;

  modules.forEach((mod, idx) => {
    const cx = startX + idx * (colW + gap);

    // Header Box
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: cx, y: startY, w: colW, h: 0.6, rectRadius: 0.08,
      fill: { color: CARD_HEADER }, line: { color: mod.color, width: 2 }, shadow: softShadow()
    });
    s.addText(mod.title, {
      x: cx, y: startY, w: colW, h: 0.6,
      fontFace: FONT_TITLE, fontSize: 12.5, bold: true, color: mod.color, align: "center", valign: "middle"
    });

    // Sub-items
    mod.items.forEach((item, iIdx) => {
      const iy = startY + 0.75 + iIdx * 0.58;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: cx, y: iy, w: colW, h: 0.5, rectRadius: 0.05,
        fill: { color: CARD_BG }, line: { color: "334155", width: 1 }
      });
      s.addText(item, {
        x: cx + 0.1, y: iy, w: colW - 0.2, h: 0.5,
        fontFace: FONT_BODY, fontSize: 11, color: TEXT_WHITE, align: "center", valign: "middle"
      });
    });
  });
}

/* =========================================================================
   FIG 3 — Multi-Party Trade Matching & Execution Algorithmic Flow
   ========================================================================= */
function buildFig3() {
  let s = createSlide("FIG. 3 — Multi-Party Trade Matching Algorithmic Flow", "Sequential Lifecycle from Skill Input to DFS Cycle Detection & FCM Push");

  const steps = [
    { num: "01", title: "User Skill Input", desc: "Skills Offered & Requested", color: CYAN_ACCENT },
    { num: "02", title: "Regex Normalization", desc: "Strip Noise Words & Trim", color: PURPLE_ACCENT },
    { num: "03", title: "Synonym Scoring", desc: "Matrix Match (80 - 100%)", color: PRIMARY_AMBER },
    {
      num: "04", title: "DFS Cycle Search Engine", desc: "Detect Closed Trade Loops", color: "EC4899",
      subItems: ["1:1 Reciprocal Fallback", "3-Way Loop (A->B->C->A)", "4-Way Loop (A->B->C->D->A)"]
    },
    { num: "05", title: "Bottleneck Min() Score", desc: "Compute Min Leg Score", color: GREEN_ACCENT },
    { num: "06", title: "FCM Push Dispatch", desc: "Wake Devices & Send Proposal", color: "F59E0B" },
    { num: "07", title: "Trade Acceptance", desc: "Lock Session & Recommend Safe Zone", color: CYAN_ACCENT }
  ];

  const cardW = 1.55;
  const gap = 0.2;
  const startX = 0.6;
  const startY = 2.2;

  steps.forEach((step, idx) => {
    const cx = startX + idx * (cardW + gap);

    // Number Badge
    s.addShape(pres.shapes.OVAL, {
      x: cx + cardW / 2 - 0.25, y: startY, w: 0.5, h: 0.5,
      fill: { color: step.color }, shadow: softShadow()
    });
    s.addText(step.num, {
      x: cx + cardW / 2 - 0.25, y: startY, w: 0.5, h: 0.5,
      fontFace: FONT_TITLE, fontSize: 11, bold: true, color: TEXT_DARK, align: "center", valign: "middle"
    });

    // Arrow Connector
    if (idx < steps.length - 1) {
      s.addShape(pres.shapes.RIGHT_ARROW, {
        x: cx + cardW + 0.03, y: startY + 1.2, w: 0.14, h: 0.2,
        fill: { color: LINE_GRAY }, line: { color: LINE_GRAY, width: 0.5 }
      });
    }

    // Step Card
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: cx, y: startY + 0.6, w: cardW, h: step.subItems ? 3.8 : 2.5, rectRadius: 0.08,
      fill: { color: CARD_BG }, line: { color: step.color, width: 1.5 }, shadow: softShadow()
    });

    s.addText(step.title, {
      x: cx + 0.05, y: startY + 0.75, w: cardW - 0.1, h: 0.75,
      fontFace: FONT_TITLE, fontSize: 11.5, bold: true, color: TEXT_WHITE, align: "center", valign: "top"
    });

    s.addText(step.desc, {
      x: cx + 0.05, y: startY + 1.5, w: cardW - 0.1, h: 0.6,
      fontFace: FONT_BODY, fontSize: 9.5, italic: true, color: TEXT_MUTED, align: "center", valign: "top"
    });

    if (step.subItems) {
      step.subItems.forEach((sub, sIdx) => {
        const sy = startY + 2.15 + sIdx * 0.7;
        s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
          x: cx + 0.08, y: sy, w: cardW - 0.16, h: 0.6, rectRadius: 0.05,
          fill: { color: CARD_HEADER }, line: { color: step.color, width: 1 }
        });
        s.addText(sub, {
          x: cx + 0.1, y: sy, w: cardW - 0.2, h: 0.6,
          fontFace: FONT_BODY, fontSize: 9, color: CYAN_ACCENT, align: "center", valign: "middle"
        });
      });
    }
  });
}

/* =========================================================================
   FIG 4 — Asymmetric Dual-Layer Post-Trade Feedback & Trust Workflow
   ========================================================================= */
function buildFig4() {
  let s = createSlide("FIG. 4 — Asymmetric Dual-Layer Feedback Workflow", "Decoupled Private Platform Safety Audit & Public Skill Endorsement Capture");

  const nodes = [
    "Trade Session Completion Event",
    "Trigger ReviewModal Component",
    "Stage 1: Private Safety Audit",
    "Stage 2: Public Skill Endorsement",
    "Encrypted Admin Safety DB",
    "Public Profile Endorsement Page",
    "System Accreditation Recalculation",
    "+1.0 Time Credit Minting"
  ];

  const rows = [
    nodes.slice(0, 4),
    nodes.slice(4, 8)
  ];

  rows.forEach((row, rIdx) => {
    const y = 2.0 + rIdx * 2.4;
    const cardW = 2.6;
    const gap = 0.45;
    const startX = 0.7;

    row.forEach((item, cIdx) => {
      const x = startX + cIdx * (cardW + gap);
      const overallIndex = rIdx * 4 + cIdx + 1;

      // Chevron Card
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: x, y: y, w: cardW, h: 1.2, rectRadius: 0.1,
        fill: { color: CARD_BG }, line: { color: PRIMARY_AMBER, width: 1.5 }, shadow: softShadow()
      });

      // Index Pill
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: x + 0.15, y: y + 0.15, w: 0.6, h: 0.3, rectRadius: 0.05,
        fill: { color: CYAN_ACCENT }
      });
      s.addText(`STEP ${overallIndex}`, {
        x: x + 0.15, y: y + 0.15, w: 0.6, h: 0.3,
        fontFace: FONT_TITLE, fontSize: 8.5, bold: true, color: TEXT_DARK, align: "center", valign: "middle"
      });

      s.addText(item, {
        x: x + 0.15, y: y + 0.45, w: cardW - 0.3, h: 0.65,
        fontFace: FONT_TITLE, fontSize: 12, bold: true, color: TEXT_WHITE, align: "center", valign: "middle"
      });

      // Arrow within row
      if (cIdx < row.length - 1) {
        s.addShape(pres.shapes.RIGHT_ARROW, {
          x: x + cardW + 0.1, y: y + 0.45, w: 0.25, h: 0.3,
          fill: { color: CYAN_ACCENT }, line: { color: CYAN_ACCENT, width: 0.5 }
        });
      }
    });

    // Row connecting arrow
    if (rIdx === 0) {
      s.addShape(pres.shapes.DOWN_ARROW, {
        x: startX + 3 * (cardW + gap) + cardW / 2 - 0.15, y: y + 1.3, w: 0.3, h: 0.8,
        fill: { color: PRIMARY_AMBER }, line: { color: PRIMARY_AMBER, width: 0.5 }
      });
    }
  });
}

/* =========================================================================
   FIG 5 — Automated System Accreditation & Reputation Recalculation Loop
   ========================================================================= */
function buildFig5() {
  let s = createSlide("FIG. 5 — System Accreditation & Reputation Loop", "Dynamic Verification Badging & Multi-Factor Threshold Evaluation");

  const topPipeline = [
    { title: "Review Submission Payload", color: CYAN_ACCENT },
    { title: "Fastify Review Handler", color: PURPLE_ACCENT },
    { title: "recalculateUserReputation()", color: PRIMARY_AMBER },
    { title: "Multi-Factor Metric Filter", color: GREEN_ACCENT },
    { title: "Accreditation Router", color: "EC4899" }
  ];

  const w = 2.1;
  const gap = 0.3;
  const startX = 0.65;
  const yTop = 1.8;

  topPipeline.forEach((node, idx) => {
    const x = startX + idx * (w + gap);

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: x, y: yTop, w: w, h: 0.9, rectRadius: 0.08,
      fill: { color: CARD_BG }, line: { color: node.color, width: 2 }, shadow: softShadow()
    });
    s.addText(node.title, {
      x: x + 0.1, y: yTop, w: w - 0.2, h: 0.9,
      fontFace: FONT_TITLE, fontSize: 11.5, bold: true, color: TEXT_WHITE, align: "center", valign: "middle"
    });

    if (idx < topPipeline.length - 1) {
      s.addShape(pres.shapes.RIGHT_ARROW, {
        x: x + w + 0.05, y: yTop + 0.3, w: 0.2, h: 0.3,
        fill: { color: CYAN_ACCENT }
      });
    }
  });

  // Branching Router Split
  const branchY = 3.4;
  const bW = 4.2;

  // Qualified Branch
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 1.8, y: branchY, w: bW, h: 1.1, rectRadius: 0.08,
    fill: { color: CARD_HEADER }, line: { color: GREEN_ACCENT, width: 2 }, shadow: softShadow()
  });
  s.addText("QUALIFIED FOR ACCREDITATION\n(Trades >= 5, Rating >= 4.5, Response >= 90%)\nGrant Badge: 'VERIFIED_COMMUNITY_MEMBER'", {
    x: 1.9, y: branchY, w: bW - 0.2, h: 1.1,
    fontFace: FONT_BODY, fontSize: 11, bold: true, color: GREEN_ACCENT, align: "center", valign: "middle"
  });

  // Pending Branch
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 7.3, y: branchY, w: bW, h: 1.1, rectRadius: 0.08,
    fill: { color: CARD_HEADER }, line: { color: "F59E0B", width: 2 }, shadow: softShadow()
  });
  s.addText("STANDARD COMMUNITY MEMBER\n(Maintain Profile Rating & Complete Trades)\nDisplay Peer Skill Badges & Testimonials", {
    x: 7.4, y: branchY, w: bW - 0.2, h: 1.1,
    fontFace: FONT_BODY, fontSize: 11, bold: true, color: "F59E0B", align: "center", valign: "middle"
  });

  // Re-convergence Stage
  const finalNodes = [
    { title: "Public Endorsement Badges", color: PRIMARY_AMBER },
    { title: "Time-Banking Credit Ledger", color: GREEN_ACCENT },
    { title: "Verified Community Trust Signal", color: CYAN_ACCENT }
  ];

  const fnW = 3.4;
  const fnGap = 0.5;
  const fnStartX = 1.0;
  const fnY = 5.2;

  finalNodes.forEach((fn, idx) => {
    const fx = fnStartX + idx * (fnW + fnGap);

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: fx, y: fnY, w: fnW, h: 0.85, rectRadius: 0.08,
      fill: { color: CARD_BG }, line: { color: fn.color, width: 2 }, shadow: softShadow()
    });
    s.addText(fn.title, {
      x: fx + 0.1, y: fnY, w: fnW - 0.2, h: 0.85,
      fontFace: FONT_TITLE, fontSize: 12.5, bold: true, color: TEXT_WHITE, align: "center", valign: "middle"
    });

    if (idx < finalNodes.length - 1) {
      s.addShape(pres.shapes.RIGHT_ARROW, {
        x: fx + fnW + 0.1, y: fnY + 0.28, w: 0.3, h: 0.3,
        fill: { color: PRIMARY_AMBER }
      });
    }
  });
}

/* =========================================================================
   FIG 6 — Geo-Constrained Safe Meetup Zone & Time-Banking Ledger Cycle
   ========================================================================= */
function buildFig6() {
  let s = createSlide("FIG. 6 — Safe Meetup Zone & Time-Banking Ledger Cycle", "Physical Exchange Safety Protocol & Immutable Time Credit Minting");

  const cycleNodes = [
    { title: "1. Trade Proposal Accepted\n(Both Participants Agreed)", color: CYAN_ACCENT, x: 5.4, y: 1.6 },
    { title: "2. Neighborhood Lookup\n(`safeZones.js` Extraction)", color: PURPLE_ACCENT, x: 8.8, y: 2.5 },
    { title: "3. Safe Zone Dispatch\n(Libraries, Tech Hubs, Cafes)", color: PRIMARY_AMBER, x: 9.2, y: 4.8 },
    { title: "4. Physical Session Execution\n(In-Person Skill Swap)", color: GREEN_ACCENT, x: 6.8, y: 6.0 },
    { title: "5. Dual Completion Sign-Off\n(In-App Signature Signal)", color: "EC4899", x: 3.8, y: 6.0 },
    { title: "6. Time Credit Minting\n(+1.0 Credit to Ledger)", color: "F59E0B", x: 1.4, y: 4.8 },
    { title: "7. Asymmetric Review Trigger\n(Private Audit + Endorsement)", color: CYAN_ACCENT, x: 1.8, y: 2.5 }
  ];

  // Center Core
  s.addShape(pres.shapes.OVAL, {
    x: 4.8, y: 3.4, w: 3.6, h: 2.0,
    fill: { color: CARD_HEADER }, line: { color: PRIMARY_AMBER, width: 2.5 }, shadow: softShadow()
  });
  s.addText("TIME-BANKING LEDGER & SAFE ZONE ENGINE", {
    x: 4.9, y: 3.4, w: 3.4, h: 2.0,
    fontFace: FONT_TITLE, fontSize: 11.5, bold: true, color: TEXT_WHITE, align: "center", valign: "middle"
  });

  cycleNodes.forEach((node) => {
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: node.x, y: node.y, w: 2.4, h: 0.8, rectRadius: 0.1,
      fill: { color: CARD_BG }, line: { color: node.color, width: 2 }, shadow: softShadow()
    });
    s.addText(node.title, {
      x: node.x + 0.1, y: node.y, w: 2.2, h: 0.8,
      fontFace: FONT_TITLE, fontSize: 10.5, bold: true, color: TEXT_WHITE, align: "center", valign: "middle"
    });
  });
}

/* =========================================================================
   FIG 7 — Multi-Layer Database & Data Persistence Architecture
   ========================================================================= */
function buildFig7() {
  let s = createSlide("FIG. 7 — Multi-Layer Database & Data Persistence Architecture", "MongoDB Atlas Data Store, Encrypted Safety Audits & Real-Time Socket Channels");

  // Root Box
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 4.4, y: 1.3, w: 4.5, h: 0.65, rectRadius: 0.1,
    fill: { color: PRIMARY_AMBER }, line: { color: TEXT_WHITE, width: 1.5 }, shadow: softShadow()
  });
  s.addText("Bartexova Data Persistence & Storage Layer", {
    x: 4.4, y: 1.3, w: 4.5, h: 0.65,
    fontFace: FONT_TITLE, fontSize: 15, bold: true, color: TEXT_DARK, align: "center", valign: "middle"
  });

  const tiers = [
    {
      title: "Primary MongoDB Store",
      subtitle: "MongoDB Atlas Repository",
      color: CYAN_ACCENT,
      items: ["User Profiles & Firebase UIDs", "Skills Offered & Skills Wanted", "Trade Proposals & Session Logs", "Neighborhood & Geo Coordinates"]
    },
    {
      title: "Asymmetric Review Store",
      subtitle: "Decoupled Storage Collections",
      color: PURPLE_ACCENT,
      items: ["Encrypted Private Safety Audits", "Admin Access Control (`/reports`)", "Public Profile Skill Endorsements", "Single-Tap Skill Tags & Ratings"]
    },
    {
      title: "Real-Time & Push Storage",
      subtitle: "Sockets & FCM Tokens",
      color: GREEN_ACCENT,
      items: ["Socket.IO Chat Room Logs", "FCM Device Registration Tokens", "Time Credit Transaction Ledger", "Safe Meetup Zone Directory"]
    }
  ];

  const tw = 3.8;
  const gap = 0.4;
  const startX = 0.65;
  const startY = 2.4;

  tiers.forEach((tier, idx) => {
    const tx = startX + idx * (tw + gap);

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: tx, y: startY, w: tw, h: 0.75, rectRadius: 0.08,
      fill: { color: CARD_HEADER }, line: { color: tier.color, width: 2 }, shadow: softShadow()
    });
    s.addText(tier.title, {
      x: tx + 0.1, y: startY + 0.05, w: tw - 0.2, h: 0.35,
      fontFace: FONT_TITLE, fontSize: 13.5, bold: true, color: tier.color, align: "center"
    });
    s.addText(tier.subtitle, {
      x: tx + 0.1, y: startY + 0.4, w: tw - 0.2, h: 0.3,
      fontFace: FONT_BODY, fontSize: 10, italic: true, color: TEXT_MUTED, align: "center"
    });

    tier.items.forEach((item, iIdx) => {
      const iy = startY + 0.9 + iIdx * 0.65;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
        x: tx, y: iy, w: tw, h: 0.55, rectRadius: 0.05,
        fill: { color: CARD_BG }, line: { color: "334155", width: 1 }
      });
      s.addText(item, {
        x: tx + 0.15, y: iy, w: tw - 0.3, h: 0.55,
        fontFace: FONT_BODY, fontSize: 11, color: TEXT_WHITE, align: "center", valign: "middle"
      });
    });
  });
}

/* =========================================================================
   FIG 8 — Defense-in-Depth Security & Privacy Governance Architecture
   ========================================================================= */
function buildFig8() {
  let s = createSlide("FIG. 8 — Security & Privacy Governance Architecture", "Firebase Authentication, Zod Input Sanitization & Fastify Security Middleware");

  const pipeline = [
    { title: "Capacitor / Web Request", desc: "HTTPS / TLS Encrypted Stream", color: CYAN_ACCENT },
    { title: "Firebase Auth Token", desc: "Bearer Token Verification", color: PURPLE_ACCENT },
    { title: "Zod Schema Gate", desc: "Strict Input Validation", color: PRIMARY_AMBER },
    { title: "Fastify Pre-Handler", desc: "Auth & Identity Verification", color: GREEN_ACCENT },
    { title: "Downstream Execution", desc: "Secure Database / Match Dispatch", color: "EC4899" }
  ];

  const pw = 2.15;
  const gap = 0.25;
  const startX = 0.65;
  const startY = 1.8;

  pipeline.forEach((p, idx) => {
    const px = startX + idx * (pw + gap);

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: px, y: startY, w: pw, h: 1.1, rectRadius: 0.08,
      fill: { color: CARD_BG }, line: { color: p.color, width: 2 }, shadow: softShadow()
    });

    s.addText(p.title, {
      x: px + 0.05, y: startY + 0.15, w: pw - 0.1, h: 0.45,
      fontFace: FONT_TITLE, fontSize: 11.5, bold: true, color: TEXT_WHITE, align: "center"
    });

    s.addText(p.desc, {
      x: px + 0.05, y: startY + 0.6, w: pw - 0.1, h: 0.35,
      fontFace: FONT_BODY, fontSize: 9.5, italic: true, color: TEXT_MUTED, align: "center"
    });

    if (idx < pipeline.length - 1) {
      s.addShape(pres.shapes.RIGHT_ARROW, {
        x: px + pw + 0.05, y: startY + 0.4, w: 0.15, h: 0.3,
        fill: { color: CYAN_ACCENT }
      });
    }
  });

  // Protected Role-Based Output Target Header
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
    x: 4.1, y: 3.5, w: 5.0, h: 0.5, rectRadius: 0.08,
    fill: { color: CARD_HEADER }, line: { color: PRIMARY_AMBER, width: 2 }
  });
  s.addText("Role-Based & Access-Controlled API Route Handlers", {
    x: 4.1, y: 3.5, w: 5.0, h: 0.5,
    fontFace: FONT_TITLE, fontSize: 12, bold: true, color: PRIMARY_AMBER, align: "center", valign: "middle"
  });

  const downstream = [
    { title: "Public Endpoints", sub: "`/api/users/:id`, `/api/health`, `/api/skills`", color: CYAN_ACCENT },
    { title: "Authenticated Member Routes", sub: "`/api/trades`, `/api/reviews`, `/api/notifications/test-push`", color: PURPLE_ACCENT },
    { title: "Platform Safety Admin Routes", sub: "`/api/admin/reports`, `/api/admin/safety-audits`", color: GREEN_ACCENT }
  ];

  const dw = 3.6;
  const dGap = 0.5;
  const dStartX = 0.7;

  downstream.forEach((d, idx) => {
    const dx = dStartX + idx * (dw + dGap);

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: dx, y: 4.4, w: dw, h: 1.4, rectRadius: 0.08,
      fill: { color: CARD_BG }, line: { color: d.color, width: 2 }, shadow: softShadow()
    });

    s.addText(d.title, {
      x: dx + 0.1, y: 4.6, w: dw - 0.2, h: 0.4,
      fontFace: FONT_TITLE, fontSize: 13, bold: true, color: TEXT_WHITE, align: "center"
    });

    s.addText(d.sub, {
      x: dx + 0.1, y: 5.0, w: dw - 0.2, h: 0.5,
      fontFace: FONT_BODY, fontSize: 10.5, italic: true, color: TEXT_MUTED, align: "center"
    });
  });
}

/* =========================================================================
   FIG 9 — 3 Pathways Skill Empowerment Architecture & Tutor Engine
   ========================================================================= */
function buildFig9() {
  let s = createSlide("FIG. 9 — 3 Pathways Skill Ecosystem & AI Story Engine Architecture", "Direct P2P Barter, Curated Online Platforms Hub & Interactive AI Storytelling Tutor");

  const pathways = [
    { title: "Pathway 1: Skill Trade", sub: "Peer-to-Peer Reciprocal Barter Engine", detail: "20 Skill Categories • 2-Way Match • Time Banking", color: PRIMARY_AMBER },
    { title: "Pathway 2: Online Platforms", sub: "Curated Course Discovery Hub", detail: "Coursera • HP LIFE • Great Learning • Bookmarks", color: CYAN_ACCENT },
    { title: "Pathway 3: AI Story Mode", sub: "Interactive Storytelling Tutor", detail: "Multi-Chapter Quests • Decisions • Quizzes • XP", color: PURPLE_ACCENT }
  ];

  const pw = 3.6;
  const pGap = 0.5;
  const pStartX = 0.7;

  pathways.forEach((p, idx) => {
    const px = pStartX + idx * (pw + pGap);

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: px, y: 1.6, w: pw, h: 4.8, rectRadius: 0.1,
      fill: { color: CARD_BG }, line: { color: p.color, width: 3 }, shadow: softShadow()
    });

    s.addShape(pres.shapes.ROUNDED_RECTANGLE, {
      x: px + 0.15, y: 1.8, w: pw - 0.3, h: 0.7, rectRadius: 0.08,
      fill: { color: CARD_HEADER }, line: { color: p.color, width: 1.5 }
    });

    s.addText(p.title, {
      x: px + 0.2, y: 1.9, w: pw - 0.4, h: 0.5,
      fontFace: FONT_TITLE, fontSize: 13, bold: true, color: p.color, align: "center"
    });

    s.addText(p.sub, {
      x: px + 0.2, y: 2.7, w: pw - 0.4, h: 0.5,
      fontFace: FONT_BODY, fontSize: 11, bold: true, color: TEXT_WHITE, align: "center"
    });

    s.addText(p.detail, {
      x: px + 0.2, y: 3.4, w: pw - 0.4, h: 2.7,
      fontFace: FONT_BODY, fontSize: 10, italic: true, color: TEXT_MUTED, align: "center", valign: "middle"
    });
  });
}

// Build all slides
buildFig1();
buildFig2();
buildFig3();
buildFig4();
buildFig5();
buildFig6();
buildFig7();
buildFig8();
buildFig9();

// Save presentation
const outputPath = "Bartexova_Patent_Figures_SmartArt  -  Repaired.pptx";
pres.writeFile({ fileName: outputPath }).then((fileName) => {
  console.log(`Successfully generated editable SmartArt PPTX presentation for Bartexova Patent at: ${fileName}`);
}).catch((err) => {
  console.error("Error generating presentation:", err);
});
