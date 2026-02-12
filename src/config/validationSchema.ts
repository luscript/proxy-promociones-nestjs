import Joi, { ObjectSchema } from 'joi';
import { validateSchemaForApp, validationSchemaCsrf } from '@tiimiit-nestjs-toolkit/paas';

export const validationSchema: ObjectSchema<any> = validateSchemaForApp({
  ...validationSchemaCsrf,
  TEST_KEY: Joi.string().required(),
  NESTJS_API_URL: Joi.string().required(),
  NESTJS_API_URL_LIVENESS: Joi.string().required(),
});
