import {
  Controller,
  Get,
  Post,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('notifications')
export class NotificationsController {
  constructor(private notificationsService: NotificationsService) {}

  @UseGuards(JwtAuthGuard)
  @Get()
  async getUserNotifications(@Request() req: any) {
    const userId = req.user._id.toString();
    return this.notificationsService.getUserNotifications(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/read')
  async markAsRead(@Request() req: any, @Param('id') notificationId: string) {
    const userId = req.user._id.toString();
    return this.notificationsService.markAsRead(userId, notificationId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('mark-all-read')
  async markAllAsRead(@Request() req: any) {
    const userId = req.user._id.toString();
    return this.notificationsService.markAllAsRead(userId);
  }
}
