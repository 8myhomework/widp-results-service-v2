import { Component } from "@angular/core";
import { FormGroup, FormControl, Validators } from "@angular/forms";
import { temperaments } from "src/app/data/classifications";
import { ScorePdfMappingService } from "src/app/services/score-pdf-mapping/score-pdf-mapping.service";
import { res } from "./result";
import { questionnaire } from "./questionnaire_full.js";
import { DomSanitizer, SafeHtml } from "@angular/platform-browser";
@Component({
  selector: "app-home-page",
  templateUrl: "./home-page.component.html",
  styleUrls: ["./home-page.component.scss"],
})
export class HomePageComponent {
  typeRanges = temperaments;
  myForm: FormGroup;
  constructor(
    private mappingService: ScorePdfMappingService,
    private sanitizer: DomSanitizer
  ) {}

  genders = ["Male", "Female", "Other"];
  ageRange = ["Youth", "Adult"];
  languages = ["English", "Spanish", "Portuguese"];
  classes = ["A", "C"];
  stringForFile = "";
  filesStringsReturnObj: any = res;
  questions = questionnaire;
  pdfBuilderContent: string[] | null;
  pdfContent: any;

  ngOnInit(): void {
    //console.log(res);
    this.myForm = new FormGroup({
      numberInput: new FormControl("", [
        Validators.required,
        Validators.pattern("^[0-9]*$"),
      ]),
      gender: new FormControl(null, Validators.required),
      ageRange: new FormControl(null, Validators.required),
      language: new FormControl(null, Validators.required),
      class: new FormControl(null, Validators.required),
    });
    this.questions.forEach((q) => {
      this.myForm.addControl(
        `question_${q.id}`,
        new FormControl(null, Validators.required)
      );
    });
  }

  onSubmit(): void {
    console.log(this.myForm.value);
    let assessmentData: any = {
      age: this.myForm.value.ageRange,
      score: this.myForm.value.numberInput,
      language: this.myForm.value.language,
      gender: this.myForm.value.gender,
      class: this.myForm.value.class,
    };
    // TODO: how do we map the values of the questions?
    //this.mappingService.mapping(assessmentData);
    this.pdfBuilderContent = this.mappingService.generateFilePattern(
      this.myForm.value.language,
      this.myForm.value.ageRange,
      this.myForm.value.gender,
      this.myForm.value.class,
      this.myForm.value.numberInput
    );
    this.pdfContent = this.sanitizer.bypassSecurityTrustHtml(
      this.pdfBuilderContent.join("")
    );
    console.log(this.pdfBuilderContent);
    const questionResponses = this.getQuestionResponses();
    console.log("Responses:", questionResponses);
    if (this.myForm.valid) {
      console.log(this.myForm.value);
    }
  }

  getQuestionResponses(): { id: number; answer: any }[] {
    const responses: { id: number; answer: any }[] = [];

    this.questions.forEach((q) => {
      const controlName = `question_${q.id}`;
      const control = this.myForm.get(controlName);

      if (control) {
        responses.push({
          id: q.id,
          answer: control.value,
        });
      }
    });

    return responses;
  }
}
