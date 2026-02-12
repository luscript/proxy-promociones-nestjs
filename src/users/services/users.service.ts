import { HttpException, Inject, Injectable } from '@nestjs/common';
import { ConfigType } from '@nestjs/config';
import { HttpClientService } from '@tiimiit-nestjs-toolkit/http-client';
import { PaginationParams, PaginationResponse } from '@tiimiit-nestjs-toolkit/paas';

import { User } from '../entities/user.entity';
import { CreateUserDto, UpdateUserDto } from '../dtos/user.dto';
import { config } from '../../config';

@Injectable()
export class UsersService {
  constructor(
    @Inject(config.KEY) private readonly appConfig: ConfigType<typeof config>,
    private readonly httpClient: HttpClientService,
  ) {}

  async findAll({ page, size }: PaginationParams): Promise<PaginationResponse<User>> {
    try {
      const { data } = await this.httpClient.get(
        encodeURI(`${this.appConfig.services.nestjsAPI.url}/users`),
        {
          params: {
            page,
            size,
          },
        },
      );

      return data;
    } catch (error) {
      throw new HttpException(error.response.data.errors, error.response.status);
    }
  }

  async findOne(id: number): Promise<User> {
    try {
      const { data } = await this.httpClient.get(
        encodeURI(`${this.appConfig.services.nestjsAPI.url}/users/${id}`),
      );

      return data;
    } catch (error) {
      throw new HttpException(error.response.data.errors, error.response.status);
    }
  }

  async create(payload: CreateUserDto): Promise<User> {
    try {
      const { data } = await this.httpClient.post(
        encodeURI(`${this.appConfig.services.nestjsAPI.url}/users`),
        {
          data: payload,
        },
      );

      return data;
    } catch (error) {
      /* istanbul ignore next */
      throw new HttpException(error.response.data.errors, error.response.status);
    }
  }

  async update(id: number, payload: UpdateUserDto): Promise<User> {
    try {
      const { data } = await this.httpClient.put(
        encodeURI(`${this.appConfig.services.nestjsAPI.url}/users/${id}`),
        {
          data: payload,
        },
      );

      return data;
    } catch (error) {
      throw new HttpException(error.response.data.errors, error.response.status);
    }
  }

  async remove(id: number): Promise<boolean> {
    try {
      const { data } = await this.httpClient.delete(
        encodeURI(`${this.appConfig.services.nestjsAPI.url}/users/${id}`),
      );

      return data;
    } catch (error) {
      throw new HttpException(error.response.data.errors, error.response.status);
    }
  }
}
