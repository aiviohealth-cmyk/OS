#!/bin/bash
# check-shared-files.sh - Verifies critical markers in shared files after merge/rebase
# Usage: ./scripts/check-shared-files.sh

set -e

FAILED=0

echo "=== Checking Shared Files for Critical Markers ==="

# Check 1: Panel toggle button in klienten/page.tsx
echo ""
echo "Checking: klienten page.tsx panel-toggle feature..."
KLIENTEN_PAGE="apps/web/src/app/(core)/klienten/page.tsx"

if [ ! -f "$KLIENTEN_PAGE" ]; then
    echo "❌ FAIL: $KLIENTEN_PAGE not found"
    FAILED=1
else
    # Check for panel collapse feature markers
    # Note: accepts both legacy custom components (ChevronLeftIcon/ChevronRightIcon)
    # and lucide-react imports (ChevronLeft/ChevronRight)
    if grep -q "panelCollapsed" "$KLIENTEN_PAGE" && \
       grep -q "setPanelCollapsed" "$KLIENTEN_PAGE" && \
       grep -q "klienten-panel-collapsed" "$KLIENTEN_PAGE" && \
       grep -q "ChevronLeft" "$KLIENTEN_PAGE" && \
       grep -q "ChevronRight" "$KLIENTEN_PAGE"; then
        echo "✓ PASS: Panel toggle feature detected"
    else
        echo "❌ FAIL: Panel toggle feature markers missing in $KLIENTEN_PAGE"
        echo "   Expected markers: panelCollapsed, setPanelCollapsed, klienten-panel-collapsed, ChevronLeft(Icon), ChevronRight(Icon)"
        FAILED=1
    fi
fi

# Check 2: LocalStorage key preservation
echo ""
echo "Checking: LocalStorage keys preservation..."
if grep -q 'localStorage.getItem("klienten-panel-collapsed")' "$KLIENTEN_PAGE" && \
   grep -q 'localStorage.setItem("klienten-panel-collapsed"' "$KLIENTEN_PAGE"; then
    echo "✓ PASS: LocalStorage persistence detected"
else
    echo "❌ FAIL: LocalStorage persistence missing"
    FAILED=1
fi

echo ""
if [ $FAILED -eq 0 ]; then
    echo "=== All shared file checks passed ==="
    exit 0
else
    echo "=== Shared file checks failed ==="
    exit 1
fi
