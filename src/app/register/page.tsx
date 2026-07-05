"use client";

import React from 'react';
import RegisterForm from '@/views/components/RegisterForm';

export default function RegisterPage() {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center py-12 px-4">
      <div className="max-w-2xl w-full">
        <RegisterForm />
      </div>
    </div>
  );
}
