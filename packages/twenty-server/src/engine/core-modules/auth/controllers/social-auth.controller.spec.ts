import { Test, type TestingModule } from '@nestjs/testing';

import { GithubAuthController } from 'src/engine/core-modules/auth/controllers/social-auth.controller';
import { AuthService } from 'src/engine/core-modules/auth/services/auth.service';
import { TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { DomainServerConfigService } from 'src/engine/core-modules/domain/domain-server-config/services/domain-server-config.service';

describe('GithubAuthController', () => {
  let controller: GithubAuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GithubAuthController],
      providers: [
        {
          provide: TwentyConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'SERVER_URL') return 'http://localhost:3000';
              if (key === 'AUTH_GITHUB_CLIENT_ID') return 'client-id';
              if (key === 'AUTH_GITHUB_CLIENT_SECRET') return 'client-secret';
              return undefined;
            }),
          },
        },
        {
          provide: AuthService,
          useValue: {
            signInUpWithSocialSso: jest.fn(),
          },
        },
        {
          provide: DomainServerConfigService,
          useValue: {
            buildBaseUrl: jest.fn(() => ({
              toString: () => 'http://localhost:3000/auth/sign-in?error=Invalid+OAuth+state',
            })),
          },
        },
      ],
    }).compile();

    controller = module.get(GithubAuthController);
  });

  it('redirects with an error when the state is invalid', async () => {
    const req = { query: { code: 'code-123', state: 'not-base64-json' } } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });

  it('redirects with an error when the provider reports an error', async () => {
    const req = {
      query: { error: 'access_denied', error_description: 'User cancelled' },
    } as any;
    const res = { redirect: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() } as any;

    await controller.callback(req, res);

    expect(res.redirect).toHaveBeenCalled();
  });
});
