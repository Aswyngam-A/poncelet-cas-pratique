CREATE TABLE "calculs" (
	"id" serial PRIMARY KEY NOT NULL,
	"siren" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"entrees" jsonb NOT NULL,
	"parametres" jsonb NOT NULL,
	"resultat" jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cibles" (
	"siren" text PRIMARY KEY NOT NULL,
	"nom" text NOT NULL,
	"entite" text NOT NULL,
	"chiffre_affaires" integer,
	"effectif" integer,
	"naf" text,
	"region" text,
	"resultat_net" integer,
	"effectif_origine" text,
	"effectif_date" timestamp,
	"resultat_net_origine" text,
	"resultat_net_date" timestamp,
	"statut_registre" text DEFAULT 'non_tente' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "parametres" (
	"critere" text PRIMARY KEY NOT NULL,
	"poids" integer,
	"min" integer,
	"max" integer,
	"min_exclusif" integer,
	"prefixes" jsonb,
	"valeur" text
);
--> statement-breakpoint
ALTER TABLE "calculs" ADD CONSTRAINT "calculs_siren_cibles_siren_fk" FOREIGN KEY ("siren") REFERENCES "public"."cibles"("siren") ON DELETE no action ON UPDATE no action;