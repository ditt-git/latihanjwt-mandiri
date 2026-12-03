import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateStudentDto } from './dto/create-student.dto.js';
import { UpdateStudentDto } from './dto/update-student.dto.js';
import { Student } from './entities/student.entity.js';
import { randomUUID } from 'crypto';

@Injectable()
export class StudentsService {

private studentList: Student[] = [];

  create(createStudentDto: CreateStudentDto) : Student {
      const student: Student = {
      id: randomUUID(),
      name: createStudentDto.name,
      email: createStudentDto.email ?? null,
      major: createStudentDto.major ?? null
  };
  this.studentList.push(student)
  return student;
}

  findAll() : Student[] {
    return [...this.studentList];
  }

  findOne(id: string) : Student {
        const student = this.studentList.find(
      (s) => s.id == id
    );
    if(!student){
      throw new NotFoundException(`Student dengan id ${id} tidak ditemukan`)
    }
    return student
  }

  update(id: string, updateStudentDto: UpdateStudentDto) {
        const student = this.findOne(id)
    Object.assign(student, updateStudentDto)
    return student
  }

  remove(id: string) : void {
        const student = this.findOne(id);
    this.studentList = this.studentList.filter((s) => s.id !== student.id)
  }
}
