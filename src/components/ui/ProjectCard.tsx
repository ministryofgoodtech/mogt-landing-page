import type { Project } from "@/config/site";

type ProjectCardProps = {
  project: Project;
  featured?: boolean;
  className?: string;
};

export function ProjectCard({ project, featured = false, className = "" }: ProjectCardProps) {
  return (
    <a
      href={project.url}
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex h-full min-w-0 flex-col focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-clay ${className}`}
    >
      <div
        className={`relative overflow-hidden rounded-[1.4rem] bg-inset ${
          featured ? "aspect-[4/3] lg:flex-none" : "aspect-[4/3] lg:aspect-[16/9]"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={project.imageSrc}
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-top lg:transition lg:duration-300 lg:ease-out lg:group-hover:scale-[1.02] lg:group-focus-visible:scale-[1.02] motion-reduce:lg:transition-none motion-reduce:lg:group-hover:scale-100"
        />
      </div>
      <h3 className="mt-3 flex items-center gap-2 font-hero text-[0.7rem] font-semibold tracking-[0.18em] text-clay uppercase lg:mt-4 lg:text-[0.75rem]">
        {project.name}
        <span className="hidden text-[0.9em] lg:inline" aria-hidden="true">
          ↗
        </span>
      </h3>
    </a>
  );
}
