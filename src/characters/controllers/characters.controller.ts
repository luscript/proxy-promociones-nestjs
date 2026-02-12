import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthAzureAD } from '@tiimiit-nestjs-toolkit/auth-azure';
import { Csrf } from '@tiimiit-nestjs-toolkit/paas';

import { FilterCharacter } from '../dtos/character.dto';
import { CharactersService } from '../services/characters.service';

@ApiTags('Characters')
@Controller('characters')
@ApiBearerAuth('AzureAD-JWT')
@AuthAzureAD()
@Csrf()
export class CharactersController {
  constructor(private readonly characterService: CharactersService) {}

  @Get()
  @ApiOperation({ summary: 'Get character' })
  async getCharacter(@Query() params?: FilterCharacter): Promise<any> {
    return this.characterService.getCharacter(params);
  }
}
