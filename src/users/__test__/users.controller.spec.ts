import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpClientModule } from '@tiimiit-nestjs-toolkit/http-client';
import { LoggingModule, PaginationResponse, Typings } from '@tiimiit-nestjs-toolkit/paas';
import { cleanAllMock, createMock } from '@tiimiit-nestjs-toolkit/test-utils';
import path from 'path';
import fs from 'fs';

import { UsersController } from '../controllers/users.controller';
import { UsersService } from '../services/users.service';
import { CreateUserDto, UpdateUserDto } from '../dtos/user.dto';
import { User } from '../entities/user.entity';

import { config, validationSchema } from '../../config';

const readFixtureFile = (filePath: string) => {
  const absolutePath = path.resolve(__dirname, filePath);
  const fileContents = fs.readFileSync(absolutePath, 'utf8');
  return JSON.parse(fileContents);
};

describe('UsersController', () => {
  let app: INestApplication;
  let controller: UsersController;
  let appConfig: Typings.AppConfig;

  beforeEach(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          envFilePath: 'env.test',
          ignoreEnvFile: false,
          load: [config],
          isGlobal: true,
          validationSchema,
        }),
        HttpClientModule,
        LoggingModule,
      ],
      controllers: [UsersController],
      providers: [UsersService],
    }).compile();

    app = moduleRef.createNestApplication();
    controller = moduleRef.get<UsersController>(UsersController);
    appConfig = app.get<ConfigService>(ConfigService)['internalConfig']['config'];
    await app.init();
  });

  afterEach(async () => {
    cleanAllMock();
  });

  afterAll(async () => {
    await app.close();
  });

  it('should be defined', async () => {
    expect(controller).toBeDefined();
  });

  it('should be return all users', async () => {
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
      responseBody: readFixtureFile('../../../fixtures/nestjsAPI/users/response-users-200.json'),
    });
    const response: PaginationResponse<User> = await controller.findAll({ page: 1, size: 10 });
    expect(response).toBeDefined();
    expect(response).toEqual(expect.any(Object));
    expect(response).toHaveProperty('data');
    expect(response.data).toEqual(expect.any(Array));
    expect(response.data).toHaveLength(10);
    expect(response).toHaveProperty('meta');
    expect(response.meta).toHaveProperty('page');
    expect(response.meta).toHaveProperty('size');
    expect(response.meta).toHaveProperty('total');
    expect(response.meta).toHaveProperty('totalPages');
    expect(response.meta).toHaveProperty('hasNext');
    expect(response.meta).toHaveProperty('hasPrevious');
  });

  it('should be return exception in findAll when page greater than the total pages', async () => {
    const page = 1000;
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users`,
      method: 'get',
      statusCode: 400,
      options: {
        encodedQueryParams: true,
      },
      queryParams: {
        page,
        size: 10,
      },
      responseBody: readFixtureFile('../../../fixtures/nestjsAPI/users/response-users-400.json'),
    });
    await expect(controller.findAll({ page, size: 10 })).rejects.toThrow(
      `The page #${page} is greater than the total pages.`,
    );
  });

  it('should be return find user by id', async () => {
    const userID = 1;
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/${userID}`,
      method: 'get',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      responseBody: readFixtureFile('../../../fixtures/nestjsAPI/users/response-user-id-200.json'),
    });
    const response: User = await controller.findOne(userID);
    expect(response).toBeDefined();
    expect(response).toEqual(expect.any(Object));
    expect(response).toHaveProperty('id');
    expect(response).toHaveProperty('firstName');
    expect(response).toHaveProperty('lastName');
    expect(response).toHaveProperty('email');
    expect(response).toHaveProperty('gender');
    expect(response).toHaveProperty('seniority');
    expect(response).toHaveProperty('experience');
  });

  it('should be return error exception when find user by id and dont exist', async () => {
    const userID = 9999;
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/${userID}`,
      method: 'get',
      statusCode: 404,
      options: {
        encodedQueryParams: true,
      },
      responseBody: readFixtureFile('../../../fixtures/nestjsAPI/users/response-user-id-404.json'),
    });
    await expect(controller.findOne(userID)).rejects.toThrow(`User #${userID} not found`);
  });

  it('should be create user', async () => {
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
      responseBody: readFixtureFile(
        '../../../fixtures/nestjsAPI/users/response-create-user-200.json',
      ),
    });
    const response: User = await controller.create(payload);
    expect(response).toEqual(expect.objectContaining(payload));
  });

  it('should be update user', async () => {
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
      responseBody: readFixtureFile(
        '../../../fixtures/nestjsAPI/users/response-update-user-200.json',
      ),
    });
    const response: User = await controller.update(userID, changes);
    expect(response).toEqual({ id: userID, ...changes });
  });

  it('should be return error exception when user id dont exist for update info', async () => {
    const userID = 9999;
    const changes: UpdateUserDto = {
      firstName: 'Jhon',
      lastName: 'Doe',
      email: 'jdoe@email.com',
    };
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/${userID}`,
      method: 'put',
      statusCode: 404,
      options: {
        encodedQueryParams: true,
      },
      reqBody: { ...changes },
      responseBody: readFixtureFile('../../../fixtures/nestjsAPI/users/response-user-id-404.json'),
    });
    await expect(controller.update(userID, changes)).rejects.toThrow(`User #${userID} not found`);
  });

  it('should be remove user by id', async () => {
    const userID = 1;
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/${userID}`,
      method: 'delete',
      statusCode: 200,
      options: {
        encodedQueryParams: true,
      },
      responseBody: 'true',
    });
    const response = await controller.remove(userID);
    expect(response).toBeTruthy();
  });

  it('should be return error exception when user id dont exist for remove user', async () => {
    const userID = 9999;
    createMock({
      url: `${appConfig.services.nestjsAPI.url}/users/${userID}`,
      method: 'delete',
      statusCode: 404,
      options: {
        encodedQueryParams: true,
      },
      responseBody: readFixtureFile('../../../fixtures/nestjsAPI/users/response-user-id-404.json'),
    });
    await expect(controller.remove(userID)).rejects.toThrow(`User #${userID} not found`);
  });
});
