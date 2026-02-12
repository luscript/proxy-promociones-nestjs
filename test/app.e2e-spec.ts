import { Test, TestingModule } from '@nestjs/testing';
import { HttpException, HttpStatus, INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Typings, csrfToken } from '@tiimiit-nestjs-toolkit/paas';
import { AuthAzureGuard } from '@tiimiit-nestjs-toolkit/auth-azure';
import { cleanAllMock, createMock } from '@tiimiit-nestjs-toolkit/test-utils';
import request from 'supertest';
import { URL } from 'url';
import * as path from 'path';
import * as fs from 'fs';

import { AppModule } from '../src/app.module';
import { CreateUserDto, UpdateUserDto } from '../src/users/dtos/user.dto';

const readFixtureFile = (filePath: string) => {
  const absolutePath = path.resolve(__dirname, filePath);
  const fileContents = fs.readFileSync(absolutePath, 'utf8');
  return JSON.parse(fileContents);
};

jest.setTimeout(80000);
describe('AppController (e2e)', () => {
  let app: INestApplication;
  let appConfig: Typings.AppConfig;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(AuthAzureGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication();
    appConfig = app.get<ConfigService>(ConfigService)['internalConfig']['config'];
    app.use(csrfToken(appConfig.server.csrf));
    await app.init();
  });

  afterEach(async () => {
    cleanAllMock();
  });

  afterAll(async () => {
    await app.close();
  });

  it('(GET) /', async () => {
    return request(app.getHttpServer()).get('/').expect(200).expect('Hello World!');
  });

  it('(GET) /test-env', async () => {
    return request(app.getHttpServer()).get('/test-env').expect(200).expect('testKeyEnv-test');
  });

  it('(GET) /my-util', async () => {
    return request(app.getHttpServer()).get('/my-util').expect(200).expect('this is an util');
  });

  it('(GET) should return a CSRF token', async () => {
    return request(app.getHttpServer()).get('/token').expect(200);
  });

  it('(GET) /health/liveness', async () => {
    return request(app.getHttpServer()).get('/health/liveness').expect(200).expect({
      status: 'up',
    });
  });

  it('(GET) /health/readiness', async () => {
    const urlNestjsAPI = new URL(appConfig.services.nestjsAPI.url);
    createMock({
      url: `${urlNestjsAPI.origin}${appConfig.services.nestjsAPI.healthPath}`,
      method: 'get',
      statusCode: 200,
      responseBody: readFixtureFile('../fixtures/nestjsAPI/health-response-200.json'),
    });
    return request(app.getHttpServer()).get('/health/readiness').expect(200);
  });

  it('(GET) /characters', async () => {
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/characters`,
      method: 'get',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      responseBody: readFixtureFile('../fixtures/nestjsAPI/characters/response-200.json'),
    });
    return request(app.getHttpServer())
      .get('/characters')
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('info');
        expect(res.body).toHaveProperty('results');
        expect(res.body.info).toHaveProperty('count', 826);
        expect(res.body.info).toHaveProperty('pages', 42);
        expect(res.body.info).toHaveProperty('next');
        expect(res.body.info).toHaveProperty('prev');
        expect(res.body).toHaveProperty('results');
        expect(res.body.results.length).toBeGreaterThan(0);
        expect(res.body.results[0]).toHaveProperty('id');
        expect(res.body.results[0]).toHaveProperty('name');
        expect(res.body.results[0]).toHaveProperty('status');
        expect(res.body.results[0]).toHaveProperty('species');
        expect(res.body.results[0]).toHaveProperty('type');
        expect(res.body.results[0]).toHaveProperty('gender');
        expect(res.body.results[0]).toHaveProperty('origin');
        expect(res.body.results[0]).toHaveProperty('location');
        expect(res.body.results[0]).toHaveProperty('image');
        expect(res.body.results[0]).toHaveProperty('episode');
        expect(res.body.results[0]).toHaveProperty('url');
        expect(res.body.results[0]).toHaveProperty('created');
      });
  });

  it('(GET) /characters - with query params', async () => {
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/characters`,
      method: 'get',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      queryParams: {
        page: 1,
        name: 'rick',
        status: 'dead',
        gender: 'male',
      },
      responseBody: readFixtureFile('../fixtures/nestjsAPI/characters/response-params-200.json'),
    });
    return request(app.getHttpServer())
      .get('/characters')
      .query({ page: 1 })
      .query({ name: 'rick' })
      .query({ status: 'dead' })
      .query({ gender: 'male' })
      .expect(200)
      .expect((res) => {
        expect(res.body).toHaveProperty('info');
        expect(res.body.info).toHaveProperty('count', 54);
        expect(res.body.info).toHaveProperty('pages', 3);
        expect(res.body.info).toHaveProperty('next');
        expect(res.body.info).toHaveProperty('prev');
        expect(res.body).toHaveProperty('results');
        expect(res.body.results.length).toBeGreaterThan(0);
        expect(res.body.results[0]).toHaveProperty('id');
        expect(res.body.results[0]).toHaveProperty('name');
        expect(res.body.results[0]).toHaveProperty('status');
        expect(res.body.results[0]).toHaveProperty('species');
        expect(res.body.results[0]).toHaveProperty('type');
        expect(res.body.results[0]).toHaveProperty('gender');
        expect(res.body.results[0]).toHaveProperty('origin');
        expect(res.body.results[0]).toHaveProperty('location');
        expect(res.body.results[0]).toHaveProperty('image');
        expect(res.body.results[0]).toHaveProperty('episode');
        expect(res.body.results[0]).toHaveProperty('url');
        expect(res.body.results[0]).toHaveProperty('created');
      });
  });

  it('(GET) /characters - with invalid query params', async () => {
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/characters`,
      method: 'get',
      statusCode: 404,
      options: {
        encodedQueryParams: true,
      },
      queryParams: {
        page: 9999,
      },
      responseBody: readFixtureFile('../fixtures/nestjsAPI/characters/response-404.json'),
    });
    return request(app.getHttpServer())
      .get('/characters')
      .query({ page: 9999 })
      .expect(404)
      .catch((_error) => {
        expect(_error).toBeInstanceOf(HttpException);
        expect(_error.response.errors.message).toBe('There is nothing here');
        expect(_error.status).toBe(HttpStatus.NOT_FOUND);
      });
  });

  it('(GET) /users', async () => {
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users`,
      method: 'get',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      queryParams: {
        page: 1,
        size: 10,
      },
      responseBody: readFixtureFile('../fixtures/nestjsAPI/users/response-users-200.json'),
    });
    return request(app.getHttpServer())
      .get('/users')
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual(expect.any(Object));
        expect(res.body).toHaveProperty('data');
        expect(res.body.data.length).toBeGreaterThan(0);
        expect(res.body.data).toHaveLength(10);
        expect(res.body).toHaveProperty('meta');
        expect(res.body.meta).toHaveProperty('page');
        expect(res.body.meta).toHaveProperty('size');
        expect(res.body.meta).toHaveProperty('total');
        expect(res.body.meta).toHaveProperty('totalPages');
        expect(res.body.meta).toHaveProperty('hasNext');
        expect(res.body.meta).toHaveProperty('hasPrevious');
      });
  });

  it('(GET) /users?page=2&size=5 - with pagination', async () => {
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users`,
      method: 'get',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      queryParams: {
        page: 2,
        size: 5,
      },
      responseBody: readFixtureFile(
        '../fixtures/nestjsAPI/users/response-users-pagination-200.json',
      ),
    });
    return request(app.getHttpServer())
      .get('/users?page=2&size=5')
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual(expect.any(Object));
        expect(res.body).toHaveProperty('data');
        expect(res.body.data.length).toBeGreaterThan(0);
        expect(res.body.data).toHaveLength(5);
        expect(res.body).toHaveProperty('meta');
        expect(res.body.meta).toHaveProperty('page');
        expect(res.body.meta).toHaveProperty('size');
        expect(res.body.meta).toHaveProperty('total');
        expect(res.body.meta).toHaveProperty('totalPages');
        expect(res.body.meta).toHaveProperty('hasNext');
        expect(res.body.meta).toHaveProperty('hasPrevious');
      });
  });

  it('(GET) /users/{id}', async () => {
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/1`,
      method: 'get',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      responseBody: readFixtureFile('../fixtures/nestjsAPI/users/response-user-id-200.json'),
    });
    return request(app.getHttpServer())
      .get('/users/1')
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual(expect.any(Object));
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('email');
        expect(res.body).toHaveProperty('firstName');
        expect(res.body).toHaveProperty('lastName');
        expect(res.body).toHaveProperty('gender');
        expect(res.body).toHaveProperty('seniority');
        expect(res.body).toHaveProperty('experience');
      });
  });

  it('(POST) /users', async () => {
    const payload: CreateUserDto = {
      firstName: 'NewTestName',
      lastName: 'NewTestLastname',
      email: 'newtestmail@email.com',
      gender: 'x',
      seniority: 'senior',
      experience: 'master of developer',
    };
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users`,
      method: 'post',
      statusCode: 201,
      options: {
        encodedQueryParams: true,
      },
      reqBody: {
        ...payload,
      },
      responseBody: readFixtureFile('../fixtures/nestjsAPI/users/response-create-user-200.json'),
    });

    return request(app.getHttpServer())
      .post('/users')
      .send(payload)
      .set('Accept', 'application/json')
      .expect(201)
      .expect((res) => {
        expect(res.body).toEqual(expect.any(Object));
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('email');
        expect(res.body).toHaveProperty('firstName');
        expect(res.body).toHaveProperty('lastName');
        expect(res.body).toHaveProperty('gender');
        expect(res.body).toHaveProperty('seniority');
        expect(res.body).toHaveProperty('experience');
        expect(res.body.email).toEqual(payload.email);
        expect(res.body.firstName).toEqual(payload.firstName);
        expect(res.body.lastName).toEqual(payload.lastName);
        expect(res.body.gender).toEqual(payload.gender);
        expect(res.body.seniority).toEqual(payload.seniority);
        expect(res.body.experience).toEqual(payload.experience);
      });
  });

  it('(PUT) /users/{id}', async () => {
    const userID = 31;
    const changes: UpdateUserDto = {
      firstName: 'TestName',
      lastName: 'TestLastname',
      email: 'testmail@email.com',
      gender: 'male',
      seniority: 'senior',
      experience: 'master of developer',
    };

    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/${userID}`,
      method: 'put',
      statusCode: 201,
      options: {
        encodedQueryParams: true,
      },
      reqBody: {
        ...changes,
      },
      responseBody: readFixtureFile('../fixtures/nestjsAPI/users/response-update-user-200.json'),
    });

    return request(app.getHttpServer())
      .put(`/users/${userID}`)
      .send(changes)
      .set('Accept', 'application/json')
      .expect(200)
      .expect((res) => {
        expect(res.body).toEqual(expect.any(Object));
        expect(res.body).toHaveProperty('id');
        expect(res.body).toHaveProperty('email');
        expect(res.body).toHaveProperty('firstName');
        expect(res.body).toHaveProperty('lastName');
        expect(res.body).toHaveProperty('gender');
        expect(res.body).toHaveProperty('seniority');
        expect(res.body).toHaveProperty('experience');
        expect(res.body.email).toEqual(changes.email);
        expect(res.body.firstName).toEqual(changes.firstName);
        expect(res.body.lastName).toEqual(changes.lastName);
        expect(res.body.gender).toEqual(changes.gender);
        expect(res.body.seniority).toEqual(changes.seniority);
        expect(res.body.experience).toEqual(changes.experience);
      });
  });

  it('(DELETE) /users/{id}', async () => {
    const userID = 31;
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/${userID}`,
      method: 'delete',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      responseBody: 'true',
    });

    return request(app.getHttpServer())
      .delete(`/users/${userID}`)
      .expect(200)
      .expect((res) => {
        expect(res.body).toBeTruthy();
      });
  });
});
