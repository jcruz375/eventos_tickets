import type { IAuthSessionOutput, ILoginInput } from '@/modules/identity/application/dtos/types.js';
import type { IPasswordHasher } from '@/modules/identity/application/ports/IPasswordHasher.js';
import type { SessionIssuer } from '@/modules/identity/application/services/SessionIssuer.js';
import { InvalidCredentialsError } from '@/modules/identity/domain/errors/InvalidCredentialsError.js';
import { InvalidEmailError } from '@/modules/identity/domain/errors/InvalidEmailError.js';
import type { IUserRepository } from '@/modules/identity/domain/repositories/IUserRepository.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';

export class LoginUseCase {
  public constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly sessionIssuer: SessionIssuer,
  ) {}

  public async execute(input: ILoginInput): Promise<IAuthSessionOutput> {
    const email = this.parseEmail(input.email);
    const user = await this.userRepository.findByEmail(email.value);
    if (!user) {
      throw new InvalidCredentialsError();
    }
    const isPasswordValid = await this.passwordHasher.verify(user.passwordHash, input.password);
    if (!isPasswordValid) {
      throw new InvalidCredentialsError();
    }
    return this.sessionIssuer.issue(user);
  }

  private parseEmail(raw: string): Email {
    try {
      return Email.create(raw);
    } catch (error) {
      if (error instanceof InvalidEmailError) {
        throw new InvalidCredentialsError();
      }
      throw error;
    }
  }
}
