import type { IAuthUserOutput, IGetMeInput } from '@/modules/identity/application/dtos/types.js';
import { toAuthUserOutput } from '@/modules/identity/application/services/SessionIssuer.js';
import { UserNotFoundError } from '@/modules/identity/domain/errors/UserNotFoundError.js';
import type { IUserRepository } from '@/modules/identity/domain/repositories/IUserRepository.js';

export class GetMeUseCase {
  public constructor(private readonly userRepository: IUserRepository) {}

  public async execute(input: IGetMeInput): Promise<IAuthUserOutput> {
    const user = await this.userRepository.findById(input.userId);
    if (!user) {
      throw new UserNotFoundError();
    }
    return toAuthUserOutput(user);
  }
}
