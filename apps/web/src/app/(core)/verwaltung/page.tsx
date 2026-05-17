"use client";

import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { ROLES } from "@/lib/auth";
import { useTenant } from "@/contexts/TenantContext";
import { useSubTenant } from "@/contexts/SubTenantContext";

type ViewMode = "orgchart" | "tree" | "list";
type NodeType = "gruppe" | "mandant" | "teilmandant";

interface TreeNode {
  id: string;
  name: string;
  type: NodeType;
  status?: "active" | "inactive" | "draft";
  children?: TreeNode[];
}

const statusLabels = {
  active: "Aktiv",
  inactive: "Inaktiv",
  draft: "Entwurf",
} as const;

function StatusBadge({ status }: { status?: "active" | "inactive" | "draft" }) {
  if (!status) return null;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
        status === "active"
          ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
          : status === "draft"
            ? "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200"
            : "bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === "active"
            ? "bg-green-500"
            : status === "draft"
              ? "bg-yellow-500"
              : "bg-slate-500"
        }`}
      />
      {statusLabels[status]}
    </span>
  );
}

function NodeCard({
  node,
  isReadOnly = false,
  onClick,
}: {
  node: TreeNode;
  isReadOnly?: boolean;
  onClick?: () => void;
}) {
  const isDraft = node.status === "draft";

  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-[180px] max-w-xs p-3 bg-white dark:bg-slate-800 rounded-lg border transition-all text-left ${
        isReadOnly
          ? "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850"
          : isDraft
            ? "border-yellow-300 dark:border-yellow-700 opacity-75"
            : "border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-md"
      } cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-slate-900`}
      aria-label={`${node.type === "gruppe" ? "Gruppe" : node.type === "mandant" ? "Mandant" : "Teilmandant"} ${node.name}`}
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-slate-900 dark:text-white text-sm truncate">
            {node.name}
          </h3>
          <StatusBadge status={node.status} />
        </div>
      </div>
    </button>
  );
}

function OrgchartConnectorRow({
  nodes,
  lineHeight = "h-8",
  gap = "px-4",
  isReadOnly = false,
}: {
  nodes: TreeNode[];
  lineHeight?: string;
  gap?: string;
  isReadOnly?: boolean;
}) {
  return (
    <div className="flex items-start">
      {nodes.map((node, index) => {
        const isFirst = index === 0;
        const isLast = index === nodes.length - 1;
        const isOnly = nodes.length === 1;
        return (
          <div key={node.id} className={`flex flex-col items-center ${gap}`}>
            {/* Connector: horizontal bar at top + vertical drop */}
            <div className={`relative w-full flex justify-center ${lineHeight}`}>
              {!isOnly && !isFirst && (
                <div className="absolute right-1/2 top-0 left-0 h-px bg-slate-300 dark:bg-slate-600" />
              )}
              {!isOnly && !isLast && (
                <div className="absolute left-1/2 top-0 right-0 h-px bg-slate-300 dark:bg-slate-600" />
              )}
              <div className="w-px h-full bg-slate-300 dark:bg-slate-600" />
            </div>
            <NodeCard node={node} isReadOnly={isReadOnly} />
            {node.children && node.children.length > 0 && (
              <>
                <div className="w-px h-4 bg-slate-300 dark:bg-slate-600" />
                <OrgchartConnectorRow nodes={node.children} lineHeight="h-4" gap="px-2" />
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}

function OrgchartView({
  groupNode,
  isPDLView,
}: {
  groupNode: TreeNode;
  isPDLView: boolean;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-max p-6 flex flex-col items-center">
        {/* Root node */}
        <NodeCard node={groupNode} isReadOnly={isPDLView} />

        {/* Children with connectors */}
        {groupNode.children && groupNode.children.length > 0 && (
          <>
            <div className="w-px h-8 bg-slate-300 dark:bg-slate-600" />
            <OrgchartConnectorRow nodes={groupNode.children} />
          </>
        )}
      </div>
    </div>
  );
}

function TreeViewItem({
  node,
  level = 0,
  isExpanded,
  onToggle,
  isReadOnly = false,
}: {
  node: TreeNode;
  level?: number;
  isExpanded: boolean;
  onToggle: () => void;
  isReadOnly?: boolean;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const paddingLeft = level * 24 + 16; // 24px per level + base padding

  return (
    <div>
      <button
        type="button"
        aria-expanded={hasChildren ? isExpanded : undefined}
        onClick={onToggle}
        className="flex items-center gap-2 py-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-inset w-full text-left"
        style={{ paddingLeft: `${paddingLeft}px` }}
      >
        {/* Expand/Collapse icon */}
        {hasChildren ? (
          <svg
            className={`w-5 h-5 text-slate-500 transition-transform ${
              isExpanded ? "rotate-90" : ""
            }`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        ) : (
          <div className="w-5 h-5" aria-hidden="true" />
        )}

        {/* Node card */}
        <div className="flex-1 min-w-0">
          <NodeCard node={node} isReadOnly={isReadOnly} onClick={onToggle} />
        </div>
      </button>

      {/* Children */}
      {hasChildren && isExpanded && (
        <div>
          {node.children!.map((child) => (
            <TreeViewItem
              key={child.id}
              node={child}
              level={(level || 0) + 1}
              isExpanded={false}
              onToggle={() => {}}
              isReadOnly={isReadOnly}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function TreeView({
  groupNode,
  isPDLView,
}: {
  groupNode: TreeNode;
  isPDLView: boolean;
}) {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set([groupNode.id]));

  const toggleNode = (nodeId: string) => {
    const newExpanded = new Set(expandedNodes);
    if (newExpanded.has(nodeId)) {
      newExpanded.delete(nodeId);
    } else {
      newExpanded.add(nodeId);
    }
    setExpandedNodes(newExpanded);
  };

  return (
    <div role="tree" className="w-full">
      <TreeViewItem
        node={groupNode}
        level={0}
        isExpanded={expandedNodes.has(groupNode.id)}
        onToggle={() => toggleNode(groupNode.id)}
        isReadOnly={isPDLView}
      />
    </div>
  );
}

function ListView({
  groupNode,
  isPDLView,
}: {
  groupNode: TreeNode;
  isPDLView: boolean;
}) {
  return (
    <div className="divide-y divide-slate-200 dark:divide-slate-700">
      {/* Root */}
      <div className="p-4">
        <NodeCard node={groupNode} isReadOnly={isPDLView} />
      </div>

      {/* Children */}
      {groupNode.children?.map((child) => (
        <div key={child.id} className="p-4 pl-8">
          <NodeCard node={child} />
          {child.children?.map((grandchild) => (
            <div key={grandchild.id} className="mt-2 pl-4">
              <NodeCard node={grandchild} />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default function VerwaltungPage() {
  const { user, loading: authLoading } = useAuth();
  const { tenants, activeTenantId, loading: tenantLoading } = useTenant();
  const { subTenants, loading: subTenantLoading } = useSubTenant();
  const [viewMode, setViewMode] = useState<ViewMode>("orgchart");

  const isAdmin = user?.role === ROLES.GF;
  const isPDL = user?.role === ROLES.PDL;
  const isPDLView = isPDL;

  // Use sub-tenants from context directly — already loaded on mount via JWT tenantId
  const subTenantsData = subTenants;

  const loading = authLoading || tenantLoading || subTenantLoading;

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-600 dark:text-slate-400">Lade Verwaltungsdaten...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin && !isPDL) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Kein Zugriff</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Diese Seite ist nur für GF/PDL verfügbar.
          </p>
        </div>
      </div>
    );
  }

  // Build tree data
  const buildTreeNode = (
    name: string,
    type: NodeType,
    children?: TreeNode[],
    status?: "active" | "inactive" | "draft"
  ): TreeNode => ({
    id: `${type}-${name}`,
    name,
    type,
    status,
    children,
  });

  let groupNode: TreeNode;

  if (isAdmin) {
    // GF view: Gruppe -> Mandanten -> Teilmandanten
    // subTenantsData is scoped to the user's JWT tenantId — assign to the matching tenant,
    // or to all tenants when only one exists (covers the activeTenantId-not-yet-set case)
    const mandantenNodes = tenants.map((tenant) => {
      const tenantSubTenants =
        tenants.length === 1 || tenant.id === activeTenantId ? subTenantsData : [];
      return buildTreeNode(
        tenant.name,
        "mandant",
        tenantSubTenants.map((st) => buildTreeNode(st.name, "teilmandant", undefined, st.status)),
        "active"
      );
    });

    groupNode = buildTreeNode("Aivio Gruppe", "gruppe", mandantenNodes, "active");
  } else if (isPDL && activeTenantId) {
    // PDL view: Mandant (Header) -> eigene Teilmandanten
    const activeTenant = tenants.find((t) => t.id === activeTenantId);
    const teilmandantenNodes = subTenantsData.map((st) =>
      buildTreeNode(st.name, "teilmandant", undefined, st.status)
    );

    groupNode = buildTreeNode(
      activeTenant?.name || "Mandant",
      "mandant",
      teilmandantenNodes,
      "active"
    );
  } else {
    groupNode = buildTreeNode("Keine Daten", "gruppe", [], "inactive");
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Verwaltung</h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {isAdmin
                ? "Organigramm: Gruppe → Mandanten → Teilmandanten"
                : "Übersicht Ihrer Teilmandanten"}
            </p>
          </div>

          {/* View Toggle */}
          <div className="flex items-center gap-2 bg-white dark:bg-slate-800 rounded-lg p-1 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode("orgchart")}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors min-h-[44px] flex items-center ${
                viewMode === "orgchart"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
              aria-pressed={viewMode === "orgchart"}
            >
              Organigramm
            </button>
            <button
              type="button"
              onClick={() => setViewMode("tree")}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors min-h-[44px] flex items-center ${
                viewMode === "tree"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
              aria-pressed={viewMode === "tree"}
            >
              Baum
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors min-h-[44px] flex items-center ${
                viewMode === "list"
                  ? "bg-blue-600 text-white"
                  : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
              aria-pressed={viewMode === "list"}
            >
              Liste
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
          {viewMode === "orgchart" && <OrgchartView groupNode={groupNode} isPDLView={isPDLView} />}
          {viewMode === "tree" && <TreeView groupNode={groupNode} isPDLView={isPDLView} />}
          {viewMode === "list" && <ListView groupNode={groupNode} isPDLView={isPDLView} />}
        </div>
      </div>
    </div>
  );
}
