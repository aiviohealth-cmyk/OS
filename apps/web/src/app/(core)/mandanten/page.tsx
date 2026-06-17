"use client";

import { OrganigrammContextMenu } from "@/components/ui/ContextMenu";
import { toast } from "@/hooks/useToast";
import { useSubTenant } from "@/contexts/SubTenantContext";
import { useTenant } from "@/contexts/TenantContext";
import { useAuth } from "@/hooks/useAuth";
import {
  createSubTenant,
  createTenantGroup,
  updateSubTenant,
  updateTenantGroup,
} from "@/lib/api/sub-tenants";
import { ROLES } from "@/lib/auth";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useCallback, useState } from "react";

type ViewMode = "orgchart" | "tree" | "list";
type NodeType = "gruppe" | "mandant" | "teilmandant";
type SubTenantType = "ambulant" | "wg" | "tagespflege" | "intensiv" | "sonstiges";

interface TreeNode {
  id: string;
  name: string;
  type: NodeType;
  status?: "active" | "inactive" | "draft";
  subTenantId?: string;
  children?: TreeNode[];
}

const statusLabels = {
  active: "Aktiv",
  inactive: "Inaktiv",
  draft: "Entwurf",
} as const;

function StatusBadge({ status }: { status?: "active" | "inactive" | "draft" }) {
  if (!status || status === "active") return null;
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[4mm] font-semibold text-[8pt] ${
        status === "draft"
          ? "bg-warning-100 text-warning-800 dark:bg-warning-900 dark:text-warning-200"
          : "bg-neutral-100 text-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          status === "draft" ? "bg-warning-500" : "bg-neutral-500"
        }`}
      />
      {statusLabels[status]}
    </span>
  );
}

function canAddChild(parentType: NodeType, childType: NodeType): boolean {
  if (childType === "gruppe") {
    return parentType === "gruppe";
  }
  if (childType === "mandant") {
    return parentType === "gruppe";
  }
  if (childType === "teilmandant") {
    return parentType === "mandant" || parentType === "teilmandant";
  }
  return false;
}

function getAddableChildTypes(parentType: NodeType): NodeType[] {
  const types: NodeType[] = ["gruppe", "mandant", "teilmandant"];
  return types.filter((type) => canAddChild(parentType, type));
}

function NodeCard({
  node,
  isReadOnly = false,
  onClick,
  onEdit,
  onAdd,
}: {
  node: TreeNode;
  isReadOnly?: boolean;
  onClick?: () => void;
  onEdit?: () => void;
  onAdd?: (type: NodeType) => void;
}) {
  const isDraft = node.status === "draft";
  const addableTypes = onAdd ? getAddableChildTypes(node.type) : [];
  const hasAddableChildren = addableTypes.length > 0;

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={onClick}
        className={`min-w-[200px] max-w-xs p-3 pl-8 pr-8 bg-white dark:bg-gray-800 rounded-lg border transition-all text-left ${
          isReadOnly
            ? "border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-850"
            : isDraft
              ? "border-yellow-300 dark:border-yellow-700 opacity-75"
              : "border-gray-200 dark:border-gray-700 hover:border-gray-400 dark:hover:border-[var(--brand-ink)] hover:shadow-md"
        } cursor-pointer focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-offset-2 dark:focus:ring-offset-gray-900`}
        aria-label={`${node.type === "gruppe" ? "Gruppe" : node.type === "mandant" ? "Mandant" : "Teilmandant"} ${node.name}`}
      >
        <div className="flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-semibold text-gray-900 dark:text-white text-sm break-words text-left">
              {node.name}
            </h3>
            <StatusBadge status={node.status} />
          </div>
        </div>
      </button>

      {!isReadOnly && (onEdit || onAdd) && (
        <OrganigrammContextMenu
          nodeType={node.type}
          onEdit={
            onEdit
              ? () => {
                  onEdit();
                }
              : undefined
          }
          onAddMandant={
            onAdd && addableTypes.includes("mandant") ? () => onAdd("mandant") : undefined
          }
          onAddGruppe={onAdd && addableTypes.includes("gruppe") ? () => onAdd("gruppe") : undefined}
        />
      )}
    </div>
  );
}

function OrgchartConnectorRow({
  nodes,
  isReadOnly = false,
  onEdit,
  onAdd,
}: {
  nodes: TreeNode[];
  isReadOnly?: boolean;
  onEdit?: (node: TreeNode) => void;
  onAdd?: (node: TreeNode, childType: NodeType) => void;
}) {
  return (
    <div className="flex items-start justify-center">
      {nodes.map((node, index) => {
        const isFirst = index === 0;
        const isLast = index === nodes.length - 1;
        const isOnly = nodes.length === 1;

        return (
          <div key={node.id} className="flex flex-col items-center px-4">
            <div className="relative w-full flex justify-center h-8">
              {!isOnly && !isFirst && (
                <div className="absolute right-1/2 top-0 left-0 h-px bg-gray-300 dark:bg-gray-600" />
              )}
              {!isOnly && !isLast && (
                <div className="absolute left-1/2 top-0 right-0 h-px bg-gray-300 dark:bg-gray-600" />
              )}
              <div className="w-px h-4 bg-gray-300 dark:bg-gray-600" />
            </div>
            <NodeCard
              node={node}
              isReadOnly={isReadOnly}
              onEdit={onEdit ? () => onEdit(node) : undefined}
              onAdd={onAdd ? (type) => onAdd(node, type) : undefined}
            />
            {node.children && node.children.length > 0 && (
              <>
                <div className="w-px h-4 bg-gray-300 dark:bg-gray-600" />
                <OrgchartConnectorRow
                  nodes={node.children}
                  isReadOnly={isReadOnly}
                  onEdit={onEdit}
                  onAdd={onAdd}
                />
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
  onEdit,
  onAdd,
}: {
  groupNode: TreeNode;
  isPDLView: boolean;
  onEdit?: (node: TreeNode) => void;
  onAdd?: (node: TreeNode, childType: NodeType) => void;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <div className="min-w-max p-6 flex flex-col items-center">
        <NodeCard
          node={groupNode}
          isReadOnly={isPDLView}
          onEdit={!isPDLView && onEdit ? () => onEdit(groupNode) : undefined}
          onAdd={!isPDLView && onAdd ? (type) => onAdd(groupNode, type) : undefined}
        />

        {groupNode.children && groupNode.children.length > 0 && (
          <>
            <div className="w-px h-8 bg-gray-300 dark:bg-gray-600" />
            <OrgchartConnectorRow
              nodes={groupNode.children}
              isReadOnly={isPDLView}
              onEdit={onEdit}
              onAdd={onAdd}
            />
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
  onEdit,
  onAdd,
}: {
  node: TreeNode;
  level?: number;
  isExpanded: boolean;
  onToggle: () => void;
  isReadOnly?: boolean;
  onEdit?: (node: TreeNode) => void;
  onAdd?: (node: TreeNode, childType: NodeType) => void;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const paddingLeft = level * 24 + 16;

  return (
    <div>
      <button
        type="button"
        aria-expanded={hasChildren ? isExpanded : undefined}
        onClick={onToggle}
        className="flex items-center gap-2 py-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800 focus:outline-none focus:ring-2 focus:ring-[var(--brand-ink)] focus:ring-inset w-full text-left"
        style={{ paddingLeft: `${paddingLeft}px` }}
      >
        {hasChildren ? (
          <svg
            className={`w-5 h-5 text-gray-500 transition-transform ${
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

        <div className="flex-1 min-w-0">
          <NodeCard
            node={node}
            isReadOnly={isReadOnly}
            onClick={onToggle}
            onEdit={onEdit ? () => onEdit(node) : undefined}
            onAdd={onAdd ? (type) => onAdd(node, type) : undefined}
          />
        </div>
      </button>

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
              onEdit={onEdit}
              onAdd={onAdd}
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
  onEdit,
  onAdd,
}: {
  groupNode: TreeNode;
  isPDLView: boolean;
  onEdit?: (node: TreeNode) => void;
  onAdd?: (node: TreeNode, childType: NodeType) => void;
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
        onEdit={onEdit}
        onAdd={onAdd}
      />
    </div>
  );
}

function ListView({
  groupNode,
  isPDLView,
  onEdit,
  onAdd,
}: {
  groupNode: TreeNode;
  isPDLView: boolean;
  onEdit?: (node: TreeNode) => void;
  onAdd?: (node: TreeNode, childType: NodeType) => void;
}) {
  return (
    <div className="divide-y divide-gray-200 dark:divide-gray-700">
      <div className="p-4">
        <NodeCard
          node={groupNode}
          isReadOnly={isPDLView}
          onEdit={!isPDLView && onEdit ? () => onEdit(groupNode) : undefined}
          onAdd={!isPDLView && onAdd ? (type) => onAdd(groupNode, type) : undefined}
        />
      </div>

      {groupNode.children?.map((child) => (
        <div key={child.id} className="p-4 pl-8 flex items-center gap-4">
          <NodeCard
            node={child}
            onEdit={!isPDLView && onEdit ? () => onEdit(child) : undefined}
            onAdd={!isPDLView && onAdd ? (type) => onAdd(child, type) : undefined}
          />
        </div>
      ))}
    </div>
  );
}

interface CreateEditDialogProps {
  isOpen: boolean;
  onClose: () => void;
  mode: "create" | "edit";
  nodeType: NodeType;
  nodeName?: string;
  onSave: (name: string) => void;
}

function CreateEditDialog({
  isOpen,
  onClose,
  mode,
  nodeType,
  nodeName,
  onSave,
}: CreateEditDialogProps) {
  const [name, setName] = useState(nodeName || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onSave(name.trim());
      onClose();
    }
  };

  const getTypeLabel = (type: NodeType) => {
    switch (type) {
      case "gruppe":
        return "Gruppe";
      case "mandant":
        return "Mandant";
      case "teilmandant":
        return "Teilmandant";
    }
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-md bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6 z-50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95">
          <div className="flex items-center justify-between mb-4">
            <Dialog.Title className="text-lg font-semibold text-gray-900 dark:text-white">
              {mode === "create"
                ? `${getTypeLabel(nodeType)} erstellen`
                : `${getTypeLabel(nodeType)} bearbeiten`}
            </Dialog.Title>
            <button
              type="button"
              onClick={onClose}
              aria-label="Dialog schließen"
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary-500 rounded"
            >
              <X className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="name"
                className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
              >
                Name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:ring-[var(--brand-ink)] focus:border-[var(--brand-ink)] dark:bg-gray-700 dark:text-white"
                placeholder="Name eingeben"
              />
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={!name.trim()}
                className="px-4 py-2 text-sm font-medium text-white bg-[var(--brand-ink)] rounded-md hover:bg-[var(--brand-slate)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {mode === "create" ? `+ ${getTypeLabel(nodeType)}` : "Speichern"}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default function MandantenPage() {
  const { user, loading: authLoading } = useAuth();
  const { tenants, activeTenantId, loading: tenantLoading } = useTenant();
  const { subTenants, loading: subTenantLoading, refreshSubTenants } = useSubTenant();
  const [viewMode, setViewMode] = useState<ViewMode>("orgchart");
  const [dialogState, setDialogState] = useState<{
    isOpen: boolean;
    mode: "create" | "edit";
    nodeType: NodeType | null;
    nodeName?: string;
    parentNode: TreeNode | null;
    targetNodeId?: string;
    nodeSubTenantId?: string;
  }>({
    isOpen: false,
    mode: "create",
    nodeType: null,
    nodeName: undefined,
    parentNode: null,
    targetNodeId: undefined,
    nodeSubTenantId: undefined,
  });

  const isAdmin = user?.role === ROLES.GF;
  const isPDL = user?.role === ROLES.PDL;
  const isPDLView = isPDL;

  const subTenantsData = subTenants;

  const loading = authLoading || tenantLoading || subTenantLoading;

  const handleEdit = useCallback((node: TreeNode) => {
    setDialogState({
      isOpen: true,
      mode: "edit",
      nodeType: node.type,
      nodeName: node.name,
      parentNode: node,
      targetNodeId: node.id,
      nodeSubTenantId: node.subTenantId,
    });
  }, []);

  const handleAdd = useCallback((parentNode: TreeNode, childType: NodeType) => {
    setDialogState({
      isOpen: true,
      mode: "create",
      nodeType: childType,
      parentNode,
      targetNodeId: undefined,
    });
  }, []);

  const handleSave = useCallback(
    async (name: string) => {
      try {
        if (dialogState.mode === "create") {
          if (dialogState.nodeType === "teilmandant") {
            await createSubTenant({
              name,
              tenantId: activeTenantId!,
              type: "ambulant",
            });
            await refreshSubTenants();
          } else if (dialogState.nodeType === "gruppe") {
            await createTenantGroup({ name });
            // TODO: Refresh tenant groups
          } else if (dialogState.nodeType === "mandant") {
            toast.error(
              "Erstellung von Mandanten wird noch nicht unterstützt. Bitte wenden Sie sich an den Support."
            );
            return;
          }
        } else if (dialogState.mode === "edit") {
          if (dialogState.nodeSubTenantId && dialogState.nodeType === "teilmandant") {
            await updateSubTenant(dialogState.nodeSubTenantId, { name });
            await refreshSubTenants();
          } else if (dialogState.nodeType === "gruppe") {
            if (dialogState.targetNodeId) {
              await updateTenantGroup(dialogState.targetNodeId, { name });
              // TODO: Refresh tenant groups
            }
          } else if (dialogState.nodeType === "mandant") {
            toast.error(
              "Bearbeiten von Mandanten wird noch nicht unterstützt. Bitte wenden Sie sich an den Support."
            );
            return;
          }
        }
        setDialogState({
          isOpen: false,
          mode: "create",
          nodeType: null,
          parentNode: null,
          targetNodeId: undefined,
          nodeSubTenantId: undefined,
        });
      } catch (error) {
        console.error("Failed to save:", error);
        toast.error("Speichern fehlgeschlagen. Bitte versuchen Sie es erneut.");
      }
    },
    [
      dialogState.mode,
      dialogState.nodeType,
      dialogState.targetNodeId,
      dialogState.nodeSubTenantId,
      activeTenantId,
      refreshSubTenants,
    ]
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-[var(--brand-ink)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400">Lade Mandantendaten...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin && !isPDL) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Kein Zugriff</h1>
          <p className="text-gray-600 dark:text-gray-400">
            Diese Seite ist nur für GF/PDL verfügbar.
          </p>
        </div>
      </div>
    );
  }

  const buildTreeNode = (
    name: string,
    type: NodeType,
    children?: TreeNode[],
    status?: "active" | "inactive" | "draft",
    subTenantId?: string
  ): TreeNode => ({
    id: `${type}-${name}-${subTenantId || ""}`,
    name,
    type,
    status,
    subTenantId,
    children,
  });

  let groupNode: TreeNode;

  if (isAdmin) {
    const mandantenNodes = tenants.map((tenant) => {
      const tenantSubTenants =
        tenants.length === 1 || tenant.id === activeTenantId ? subTenantsData : [];
      return buildTreeNode(
        tenant.name,
        "mandant",
        tenantSubTenants.map((st) =>
          buildTreeNode(st.name, "teilmandant", undefined, st.status, st.id)
        ),
        "active"
      );
    });

    groupNode = buildTreeNode("Aivio Gruppe", "gruppe", mandantenNodes, "active");
  } else if (isPDL && activeTenantId) {
    const activeTenant = tenants.find((t) => t.id === activeTenantId);
    const teilmandantenNodes = subTenantsData.map((st) =>
      buildTreeNode(st.name, "teilmandant", undefined, st.status, st.id)
    );

    groupNode = buildTreeNode(
      activeTenant?.name || "Mandant",
      "mandant",
      teilmandantenNodes,
      "active"
    );
  } else {
    groupNode = buildTreeNode("Keine Mandanten im System verfügbar", "gruppe", [], "inactive");
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-4 sm:p-6 relative">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Mandanten</h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              {isAdmin
                ? "Organigramm: Gruppe → Mandanten → Teilmandanten"
                : "Übersicht Ihrer Teilmandanten"}
            </p>
          </div>

          <div className="flex items-center gap-2 bg-white dark:bg-gray-800 rounded-lg p-1 border border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={() => setViewMode("orgchart")}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors min-h-[44px] flex items-center ${
                viewMode === "orgchart"
                  ? "bg-[var(--brand-ink)] text-white"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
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
                  ? "bg-[var(--brand-ink)] text-white"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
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
                  ? "bg-[var(--brand-ink)] text-white"
                  : "text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700"
              }`}
              aria-pressed={viewMode === "list"}
            >
              Liste
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
          {viewMode === "orgchart" && (
            <OrgchartView
              groupNode={groupNode}
              isPDLView={isPDLView}
              onEdit={!isPDLView ? handleEdit : undefined}
              onAdd={!isPDLView ? handleAdd : undefined}
            />
          )}
          {viewMode === "tree" && (
            <TreeView
              groupNode={groupNode}
              isPDLView={isPDLView}
              onEdit={!isPDLView ? handleEdit : undefined}
              onAdd={!isPDLView ? handleAdd : undefined}
            />
          )}
          {viewMode === "list" && (
            <ListView
              groupNode={groupNode}
              isPDLView={isPDLView}
              onEdit={!isPDLView ? handleEdit : undefined}
              onAdd={!isPDLView ? handleAdd : undefined}
            />
          )}
        </div>
      </div>

      {dialogState.isOpen && dialogState.nodeType && (
        <CreateEditDialog
          isOpen={dialogState.isOpen}
          onClose={() =>
            setDialogState({
              isOpen: false,
              mode: "create",
              nodeType: null,
              parentNode: null,
            })
          }
          mode={dialogState.mode}
          nodeType={dialogState.nodeType}
          nodeName={dialogState.nodeName}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
