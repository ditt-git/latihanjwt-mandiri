import{
    IsString, MinLength, MaxLength, IsEmail
} from 'class-validator'

export class CreateStudentDto {
    @IsString()
    @MinLength(3)
    @MaxLength(200)
    name: string;

    @IsEmail()
    @MinLength(1)
    @MaxLength(200)
    email: string;

    @IsString()
    @MinLength(1)
    @MaxLength(200)
    major: string;
}
