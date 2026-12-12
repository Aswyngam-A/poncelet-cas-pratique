import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configurerSwagger } from './swagger.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  configurerSwagger(app);
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
