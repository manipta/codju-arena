import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  Notification,
  NotificationDocument,
} from './schemas/notification.schema';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name)
    private notificationModel: Model<NotificationDocument>,
  ) {}

  async getUserNotifications(userId: string) {
    const notifications = await this.notificationModel
      .find({ userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const unreadCount = await this.notificationModel.countDocuments({
      userId,
      isRead: false,
    });

    return {
      notifications: notifications.map((notification) => ({
        id: notification._id.toString(),
        type: notification.type,
        title: notification.title,
        message: notification.message,
        isRead: notification.isRead,
        createdAt:
          (notification as any).createdAt?.toISOString() ||
          new Date().toISOString(),
        data: notification.data || {},
      })),
      unreadCount,
    };
  }

  async createNotification(
    userId: string,
    type: string,
    title: string,
    message: string,
    data?: any,
  ) {
    const notification = new this.notificationModel({
      userId,
      type,
      title,
      message,
      data,
    });

    return notification.save();
  }

  async markAsRead(userId: string, notificationId: string) {
    return this.notificationModel.updateOne(
      { _id: notificationId, userId },
      { isRead: true },
    );
  }

  async markAllAsRead(userId: string) {
    return this.notificationModel.updateMany(
      { userId, isRead: false },
      { isRead: true },
    );
  }
}
