import React from 'react';
import Image from 'next/image';

const HeroSection: React.FC = () => {
  return (
    <div className="relative h-full w-full">
      <Image
        src="/doctor.webp"         
        alt=""
        fill
        className="object-cover"
        priority
      />
      <div className="absolute inset-0 bg-black bg-opacity-25" />
      <div className="absolute inset-0 flex flex-col justify-center items-start p-8 text-white">
        <h1 className="text-3xl font-bold mb-2">Gestión de Citas</h1>
        <h2 className="text-2xl font-semibold">Optimice la atención al paciente.</h2>
        <p className="mt-2 max-w-md">
          Nuestra plataforma centraliza la gestión de pacientes, mejorando la
          eficiencia y la calidad del servicio.
        </p>
      </div>
    </div>
  );
};

export default HeroSection;