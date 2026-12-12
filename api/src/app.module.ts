import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { DatabaseModule } from './db/database.module.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AppController],
})
export class AppModule {}
