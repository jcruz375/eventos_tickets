import type {
  IAuthSessionOutput,
  IRegisterUserInput,
} from '@/modules/identity/application/dtos/types.js';
import type { ICpfProtectionService } from '@/modules/identity/application/ports/ICpfProtectionService.js';
import type { IPasswordHasher } from '@/modules/identity/application/ports/IPasswordHasher.js';
import type { SessionIssuer } from '@/modules/identity/application/services/SessionIssuer.js';
import { MIN_PASSWORD_LENGTH, USER_ROLES } from '@/modules/identity/domain/constants.js';
import { User } from '@/modules/identity/domain/entities/User.js';
import { CpfAlreadyInUseError } from '@/modules/identity/domain/errors/CpfAlreadyInUseError.js';
import { EmailAlreadyInUseError } from '@/modules/identity/domain/errors/EmailAlreadyInUseError.js';
import { WeakPasswordError } from '@/modules/identity/domain/errors/WeakPasswordError.js';
import type { IUserRepository } from '@/modules/identity/domain/repositories/IUserRepository.js';
import { Cpf } from '@/modules/identity/domain/value-objects/Cpf.js';
import { Email } from '@/modules/identity/domain/value-objects/Email.js';

export class RegisterUserUseCase {
  public constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly cpfProtection: ICpfProtectionService,
    private readonly sessionIssuer: SessionIssuer,
  ) {}

  public async execute(input: IRegisterUserInput): Promise<IAuthSessionOutput> {
    const email = Email.create(input.email);
    const cpf = Cpf.create(input.cpf);
    if (input.password.length < MIN_PASSWORD_LENGTH) {
      throw new WeakPasswordError(MIN_PASSWORD_LENGTH);
    }

    const protectedCpf = this.cpfProtection.protect(cpf);
    const [existingByEmail, existingByCpf] = await Promise.all([
      this.userRepository.findByEmail(email.value),
      this.userRepository.findByCpfHash(protectedCpf.hash),
    ]);
    if (existingByEmail) {
      throw new EmailAlreadyInUseError();
    }
    if (existingByCpf) {
      throw new CpfAlreadyInUseError();
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const user = User.create({
      name: input.name,
      email,
      cpfEncrypted: protectedCpf.encrypted,
      cpfHash: protectedCpf.hash,
      cpfMasked: protectedCpf.masked,
      passwordHash,
      role: input.role ?? USER_ROLES.BUYER,
    });
    await this.userRepository.save(user);
    return this.sessionIssuer.issue(user);
  }
}
