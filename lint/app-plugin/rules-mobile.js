import { ancestors, attr, attrString, classVisitor, elName, isClient, isFn, isPage, isUiFile, jsxText, msg, norm, splitVariant, strings } from "./util.js";

const SUCCESS = /^(saved|rated|added|signed (in|up|out)|followed|unfollowed|updated|done|success|created|removed|deleted|welcome|post published|thanks)\b/i;
/** web-responsiveness toasts / ui U25 / mobile-web M21: no toast for a result already visible. */
export const noVisibleSuccessToast = {
  meta: { type: "problem", docs: { description: "No success toasts for visible results" } },
  create(context) {
    return {
      CallExpression(node) {
        const c = node.callee;
        if (!(c.type === "Identifier" && /^(notify|toast)$/.test(c.name))) return;
        const a = node.arguments[0];
        const text = a && a.type === "Literal" ? String(a.value) : a && a.type === "TemplateLiteral" ? a.quasis.map((q) => q.value.cooked).join("") : "";
        if (SUCCESS.test(text.trim()))
          context.report({
            node,
            message: msg(
              `Toast "${text}" confirms a result the user can already see.`,
              "Optimistic UI is its own confirmation (the star fills, the button says Saved, the page navigates); toasts are for errors, undo and invisible effects.",
              'drop the toast. If the effect really is invisible (e.g. "Link copied"), phrase it as the effect, or disable with a reason.',
              "web-responsiveness",
              "toasts / ui U25 / mobile-web M21",
            ),
          });
      },
    };
  },
};

/** web-responsiveness R11 / ui U22: images go through next/image and reserve their box. */
export const imgReserveSize = {
  meta: { type: "problem", docs: { description: "Images via next/image with a reserved box" } },
  create(context) {
    if (!isClient(context.filename)) return {};
    const rep = (node, what) =>
      context.report({
        node,
        message: msg(
          what,
          "Unsized images shift the layout when they load (CLS); next/image also serves AVIF/WebP at the right width.",
          "use <Img> from src/ui/image (a next/image wrapper): width+height for fixed images, or fill + sizes inside a box with an aspect-* class; `priority` only for the LCP image.",
          "web-responsiveness",
          "R11 / ui U22",
        ),
      });
    return {
      JSXOpeningElement(node) {
        const n = elName(node);
        if (n === "img" && !isUiFile(context.filename)) return rep(node, "Raw <img> outside src/ui.");
        if (n !== "Image" && n !== "Img") return;
        if (node.attributes.some((a) => a.type === "JSXSpreadAttribute")) return;
        const fill = attr(node, "fill");
        if (fill && !attr(node, "sizes")) return rep(node, `<${n} fill> without sizes.`);
        if (!fill && !(attr(node, "width") && attr(node, "height"))) rep(node, `<${n}> without width/height or fill.`);
      },
    };
  },
};

/** web-responsiveness R8 / nextjs N2: internal navigation uses next/link (prefetch + client transitions). */
export const internalLinks = {
  meta: { type: "problem", docs: { description: "Internal links use next/link" } },
  create(context) {
    if (!isClient(context.filename)) return {};
    return {
      JSXOpeningElement(node) {
        if (elName(node) !== "a") return;
        const href = attrString(attr(node, "href"));
        if (!href || !href.startsWith("/") || href.startsWith("//") || attr(node, "download")) return;
        context.report({
          node,
          message: msg(
            `<a href="${href}"> to an internal page.`,
            "A plain anchor reloads the whole document and skips prefetching, so the next screen is never instant.",
            "use <Link href> from next/link (or buttonClass() on a Link for button looks).",
            "web-responsiveness",
            "R8 / nextjs N2",
          ),
        });
      },
    };
  },
};

/** web-responsiveness "Real links for navigation". */
export const noOnclickNavigate = {
  meta: { type: "problem", docs: { description: "Navigation uses <Link>, not onClick navigate()" } },
  create(context) {
    return {
      JSXAttribute(node) {
        if (!node.name || node.name.name !== "onClick" || !node.value || node.value.type !== "JSXExpressionContainer") return;
        const e = node.value.expression;
        if (!isFn(e)) return;
        const body = e.body;
        const call =
          body.type === "CallExpression"
            ? body
            : body.type === "BlockStatement" && body.body.length === 1 && body.body[0].type === "ExpressionStatement"
              ? body.body[0].expression
              : null;
        const callee = call && call.type === "CallExpression" ? call.callee : null;
        const isNav =
          callee &&
          ((callee.type === "Identifier" && callee.name === "navigate") ||
            (callee.type === "MemberExpression" &&
              !callee.computed &&
              /^(push|replace)$/.test(callee.property.name) &&
              callee.object.type === "Identifier" &&
              /^router$/i.test(callee.object.name)));
        if (isNav)
          context.report({
            node,
            message: msg(
              "onClick only navigates (navigate()/router.push()).",
              "A click handler breaks modified clicks, middle-click/new tab, prefetch and link semantics.",
              "render a <Link href=...> from next/link (or buttonClass() on a Link) instead.",
              "web-responsiveness",
              "R8 / react-design D16",
            ),
          });
      },
    };
  },
};

/** mobile-web M11/M20: no vh; dvh never on content height; no bottom safe-area page padding. */
export const viewportUnits = {
  meta: { type: "problem", docs: { description: "Viewport-unit and safe-area discipline" } },
  create(context) {
    const f = context.filename;
    if (!isClient(f)) return {};
    const chrome = isUiFile(f) || /components\/(SiteHeader|SiteFooter|MobileMenu)\.tsx$/.test(norm(f));
    const rep = (node, what, why, fix) => context.report({ node, message: msg(what, why, fix, "mobile-web", "M11 / M20") });
    const visitor = classVisitor((t, node) => {
      const b = splitVariant(t)[1];
      if (/^(h|min-h|max-h)-screen$/.test(b) || /\d+vh\b/.test(b))
        rep(
          node,
          `"${t}" uses vh.`,
          "100vh is taller than the visible area on phones (it ignores the toolbar).",
          "use svh for content and heroes (min-h-svh), dvh only for app-height chrome such as sheets.",
        );
      else if (!chrome && /^(h|min-h)-dvh$/.test(b))
        rep(
          node,
          `"${t}" puts dvh on content height.`,
          "dvh changes as mobile toolbars show and hide, so the document height jumps at the end of the page.",
          "use min-h-svh (static) for content; dvh only for sheets/fixed chrome.",
        );
      else if (isPage(f) && /^(pb|mb)-safe/.test(b))
        rep(
          node,
          `"${t}" adds env(safe-area-inset-bottom) to page padding.`,
          "iOS Chrome flips the bottom inset between 0 and 34px at the end of the page, a ~200px jump.",
          "keep bottom clearance a constant (the root layout's); only fixed chrome (menus, sheet footers, toasts) uses the bottom inset.",
        );
    });
    return {
      ...visitor,
      Literal(node) {
        if (typeof node.value === "string" && /\b100vh\b/.test(node.value))
          rep(node, '"100vh" in a string.', "100vh ignores mobile toolbars.", "use 100svh (content) or 100dvh (sheets).");
      },
    };
  },
};

const TEXT_INPUTS = /^(input|textarea|TextInput|TextArea|PrefixInput|SearchBox)$/;
/** mobile-web M3: inputs are >= 16px on phones (iOS zooms otherwise). */
export const inputFontSize = {
  meta: { type: "problem", docs: { description: "Inputs >= 16px on phones" } },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (!TEXT_INPUTS.test(elName(node))) return;
        const type = attrString(attr(node, "type"));
        if (type && /^(file|checkbox|radio|range|hidden|submit|button|color)$/.test(type)) return;
        const cls = attr(node, "className");
        if (!cls) return;
        const all = strings(cls.value).flatMap((s) => s.value.split(/\s+/));
        // A phone override (max-md:text-16) wins over the base size.
        if (all.some((t) => /^max-md:text-(1[6-9]|[2-9]\d)$/.test(t))) return;
        for (const t of all) {
          const [v, b] = splitVariant(t);
          if (/(^|:)(md|lg|xl|min-md):$/.test(v)) continue;
          const m = b.match(/^text-(\d+(?:_\d)?|xs|sm|base)$/);
          if (!m) continue;
          const px = m[1] === "xs" ? 12 : m[1] === "sm" ? 14 : m[1] === "base" ? 16 : Number(m[1].replace("_", "."));
          if (px < 16)
            context.report({
              node,
              message: msg(
                `"${t}" makes this field ${px}px on phones.`,
                "iOS Safari zooms the page when a focused input is under 16px.",
                'keep 16px on phones and shrink from md up: "text-16 md:text-14". Never fix zoom with maximum-scale.',
                "mobile-web",
                "M3",
              ),
            });
        }
      },
    };
  },
};

/** mobile-web M5 / web-responsiveness R17: interactive elements are at least 44px tall on phones (root is 16px, so h-11 = 44px). */
export const tapTargetSize = {
  meta: { type: "problem", docs: { description: "Touch targets >= 44px" } },
  create(context) {
    if (!isClient(context.filename)) return {};
    return {
      JSXOpeningElement(node) {
        if (!/^(a|button|Link|summary|label)$/.test(elName(node))) return;
        const cls = attr(node, "className");
        if (!cls) return;
        const tokens = strings(cls.value)
          .flatMap((s) => s.value.split(/\s+/))
          .filter(Boolean);
        if (tokens.some((t) => /^(min-h-tap|min-h-11|min-h-12|size-tap|h-tap)$/.test(splitVariant(t)[1]))) return;
        for (const t of tokens) {
          const [v, b] = splitVariant(t);
          if (/(^|:)(md|lg|xl):$/.test(v) && !/max-md:$/.test(v)) continue;
          const m = b.match(/^(h|size)-(\d+(?:\.\d)?)$/);
          if (m && Number(m[2]) < 11)
            context.report({
              node,
              message: msg(
                `"${t}" makes this ${elName(node)} ${Number(m[2]) * 4}px tall.`,
                "Touch targets must be at least 44x44 CSS px on phones.",
                'use the tap token ("min-h-tap" / "size-tap"), or keep the visual small and pad the hit area to 44px; desktop-only sizes go behind md:.',
                "mobile-web",
                "M5 / web-responsiveness R17",
              ),
            });
        }
      },
    };
  },
};

/** mobile-web M1: an input being typed in never remounts. */
export const noInputKey = {
  meta: { type: "problem", docs: { description: "No key on inputs" } },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (!TEXT_INPUTS.test(elName(node))) return;
        const k = attr(node, "key");
        if (k && k.value && k.value.type === "JSXExpressionContainer")
          context.report({
            node: k,
            message: msg(
              "A dynamic key on a text field.",
              "When the key changes (value, URL, query) React remounts the input: focus is lost and the iOS keyboard closes mid-typing.",
              "remove the key; keep one input node across updates and sync state instead.",
              "mobile-web",
              "M1",
            ),
          });
      },
    };
  },
};

/** mobile-web M2: focus() inside the user gesture, never deferred. */
export const noDeferredFocus = {
  meta: { type: "problem", docs: { description: "No focus() in timers" } },
  create(context) {
    return {
      CallExpression(node) {
        const c = node.callee;
        if (!(c.type === "MemberExpression" && !c.computed && c.property.name === "focus")) return;
        const timer = ancestors(node).find(
          (p) => p.type === "CallExpression" && p.callee.type === "Identifier" && /^(setTimeout|setInterval)$/.test(p.callee.name),
        );
        const timer2 = ancestors(node).find(
          (p) => p.type === "CallExpression" && p.callee.type === "MemberExpression" && /^(setTimeout|setInterval)$/.test(p.callee.property.name),
        );
        if (timer || timer2)
          context.report({
            node,
            message: msg(
              "focus() inside a timer.",
              "iOS only opens the keyboard for focus() called synchronously in the tap.",
              "focus in the event handler (or an always-mounted proxy element).",
              "mobile-web",
              "M2",
            ),
          });
      },
    };
  },
};

/** mobile-web section 7: never type="number" (IDs, handles, counts typed by people). */
export const noNumberInput = {
  meta: { type: "problem", docs: { description: 'No type="number"' } },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (TEXT_INPUTS.test(elName(node)) && attrString(attr(node, "type")) === "number")
          context.report({
            node,
            message: msg(
              'type="number" on a field.',
              "Number inputs scroll-change values, drop leading zeros and show spinners.",
              'use type="text" inputMode="numeric" (plus pattern).',
              "mobile-web",
              "M3 / section 7",
            ),
          });
      },
    };
  },
};

/** web-responsiveness R1/R2: loading states are measured skeletons, not pulses or text. */
export const noHandRolledLoading = {
  meta: { type: "problem", docs: { description: "Loading via MeasuredSkeleton only" } },
  create(context) {
    const f = norm(context.filename);
    if (!isClient(f)) return {};
    const visitor = classVisitor((t, node) => {
      if (splitVariant(t)[1] === "animate-pulse")
        context.report({
          node,
          message: msg(
            `"${t}" is a hand-rolled shimmer.`,
            "Skeletons are static (no pulse) and shaped like the loaded layout.",
            "render a loading.tsx / Suspense fallback built from the real component with sample data (src/ui/skeleton).",
            "web-responsiveness",
            "R1 / R2",
          ),
        });
    });
    return {
      ...visitor,
      JSXElement(node) {
        if (/^(p|div|span)$/.test(elName(node.openingElement)) && /^Loading(\.\.\.|…)?$/i.test(jsxText(node)))
          context.report({
            node,
            message: msg(
              "Text-only loading state.",
              "A destination-shaped skeleton keeps layout stable and reads as progress.",
              "render a skeleton shaped like the destination (src/ui/skeleton) in loading.tsx or a Suspense fallback.",
              "web-responsiveness",
              "R1",
            ),
          });
      },
    };
  },
};

/** seo / security: external target=_blank links carry rel="noopener noreferrer". */
export const externalLinkRel = {
  meta: { type: "problem", docs: { description: "target=_blank needs rel=noopener" } },
  create(context) {
    return {
      JSXOpeningElement(node) {
        if (attrString(attr(node, "target")) !== "_blank") return;
        const rel = attr(node, "rel");
        const v = attrString(rel);
        if (!rel || (v !== undefined && !/\bnoopener\b/.test(v)))
          context.report({
            node,
            message: msg(
              'target="_blank" without rel="noopener".',
              "The opened page gets window.opener and can redirect this tab (reverse tabnabbing).",
              'add rel="noopener noreferrer" (external links open this way).',
              "seo",
              "S18 / security",
            ),
          });
      },
    };
  },
};
