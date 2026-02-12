import { ICsrfRequest } from '@tiimiit-nestjs-toolkit/paas';
import { Controller, Get, Req } from '@nestjs/common';
import { AuthAzureAD } from '@tiimiit-nestjs-toolkit/auth-azure';
import { ApiBearerAuth } from '@nestjs/swagger';

import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('/')
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('test-env')
  getTestEnv(): string {
    return this.appService.getTestEnv();
  }

  @Get('my-util')
  getMyUtil() {
    return this.appService.getMyCustomUtil();
  }

  @Get('/token')
  @ApiBearerAuth('AzureAD-JWT')
  @AuthAzureAD()
  getCsrfToken(@Req() req: ICsrfRequest): void {
    req.csrfToken();
  }
}
