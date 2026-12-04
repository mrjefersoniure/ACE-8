import { ServiceOrder, ServiceOrderCommentItem } from "../../domain/entities/ServiceOrder.js";

export interface CreateServiceOrderInput {
  description: string;
  amount: number;
  expenseDate: string;
  unit: string;
  category?: string;
  notes?: string;
  maintenanceRequestId?: string;
  requesterId: string;
}

export interface TransitionServiceOrderStatusInput {
  id: string;
  paymentStatus: string;
  actorRole: string;
}

export interface AddServiceOrderCommentInput {
  serviceOrderId: string;
  userId: string;
  comment: string;
}

export interface ServiceOrderOutput {
  id: string;
  description: string;
  amount: number;
  paymentStatus: string;
  expenseDate: string;
  unit: string;
  category: string;
  notes: string | null;
  requesterId: string;
  maintenanceRequestId: string | null;
  comments: ServiceOrderCommentItem[];
  createdAt: Date;
  updatedAt: Date;
}

export function toServiceOrderOutput(entity: ServiceOrder): ServiceOrderOutput {
  return {
    id: entity.id,
    description: entity.description,
    amount: entity.amount,
    paymentStatus: entity.paymentStatus,
    expenseDate: entity.expenseDate,
    unit: entity.unit,
    category: entity.category,
    notes: entity.notes,
    requesterId: entity.requesterId,
    maintenanceRequestId: entity.maintenanceRequestId,
    comments: entity.comments,
    createdAt: entity.createdAt,
    updatedAt: entity.updatedAt,
  };
}
