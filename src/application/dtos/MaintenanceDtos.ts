import { MaintenanceCommentItem, MaintenanceRequest } from "../../domain/entities/MaintenanceRequest.js";

export interface CreateMaintenanceInput {
  occurrence: string;
  unit: string;
  category?: string;
  priority?: string;
  estimatedCost?: number;
  requesterId: string;
}

export interface TransitionMaintenanceStatusInput {
  id: string;
  status: string;
  cancelReason?: string;
  actorRole: string;
}

export interface AddMaintenanceCommentInput {
  maintenanceRequestId: string;
  userId: string;
  comment: string;
}

export interface MaintenanceOutput {
  id: string;
  occurrence: string;
  unit: string;
  category: string;
  priority: string;
  status: string;
  estimatedCost: number;
  slaDeadline: Date;
  slaBreached: boolean;
  cancelReason: string | null;
  requesterId: string;
  comments: MaintenanceCommentItem[];
  createdAt: Date;
  updatedAt: Date;
}

export function toMaintenanceOutput(entity: MaintenanceRequest): MaintenanceOutput {
  return {
    id: entity.id,
    occurrence: entity.occurrence,
    unit: entity.unit,
    category: entity.category,
    priority: entity.priority,
    status: entity.status,
    estimatedCost: entity.estimatedCost,
    slaDeadline: entity.slaDeadline,
    slaBreached: entity.isSlaBreached(),
    cancelReason: entity.cancelReason,
    requesterId: entity.requesterId,
    comments: entity.comments,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
