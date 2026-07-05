"use client";

import React from 'react';
import HeroSection from '@/views/components/HeroSection';
import LoginForm from '@/views/components/LoginForm';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex">
      <div className="hidden md:block w-1/2">
        <HeroSection />
      </div>
      <div className="flex flex-col justify-center items-center w-full md:w-1/2 bg-gray-50">
        <div className="max-w-md w-full p-6">
          <h1 className="text-2xl font-bold mb-6 text-center">
            Puesto de Salud Chunchuquillo Colasay - Jaén
          </h1>
          <LoginForm />
        </div>
      </div>
    </div>
  );
}