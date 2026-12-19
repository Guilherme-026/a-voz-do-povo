import { createRepositoryFromEnv } from './repositories/signalRepository';
import { SignalService } from './services/signalService';
import { createApp } from './app';

async function bootstrap() {
  const repository = createRepositoryFromEnv();
  const service = new SignalService(repository);
  await service.init();

  const app = createApp(service);
  const port = Number(process.env.PORT || 8080);
  const host = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';

  app.listen(port, host, () => {
    console.log(`[A Voz do Povo API] rodando em http://localhost:${port} (storage=${service.getStorageMode()})`);
  });
}

bootstrap().catch((error) => {
  console.error('[A Voz do Povo API] Falha fatal na inicialização:', error);
  process.exit(1);
});
