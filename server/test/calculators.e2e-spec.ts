import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

describe('Calculator precision and rounding (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('uses decimal arithmetic and half-even rounding for consolidation inputs', async () => {
    const exactCents = await request(app.getHttpServer())
      .post('/calculators/consolidation')
      .send({ principal: '0.30', annualRate: '0', termMonths: 3 })
      .expect(201);

    expect(exactCents.body).toMatchObject({
      principal: '0.30',
      monthlyInstallment: '0.10',
      totalRepayment: '0.30',
    });

    const halfEvenTie = await request(app.getHttpServer())
      .post('/calculators/consolidation')
      .send({ principal: '2.685', annualRate: '0', termMonths: 1 })
      .expect(201);

    expect(halfEvenTie.body).toMatchObject({
      principal: '2.68',
      monthlyInstallment: '2.68',
      totalRepayment: '2.68',
    });
  });
});
