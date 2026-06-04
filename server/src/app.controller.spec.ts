import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { describe, beforeEach, it } from 'node:test';
import assert from 'node:assert/strict';

void describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  void describe('root', () => {
    void it('should return "Hello World!"', () => {
      assert.equal(appController.getHello(), 'Hello World!');
    });
  });
});
